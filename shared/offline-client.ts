import type { WatchQueryOptions } from "convex/react";
import { ConvexReactClient } from "convex/react";
import type {
  ArgsAndOptions,
  FunctionArgs,
  FunctionReturnType,
} from "convex/server";
import { getFunctionName } from "convex/server";
import { ConvexError } from "convex/values";
import { api } from "../convex/_generated/api";
import { today } from "./dates";
import type { NewEntry, Storage } from "./outbox";
import { createOutbox, Interrupted } from "./outbox";

// Convex keeps nothing on the device, and gives up on signing in after a while
// without internet. This client adds what offline entry needs: saved copies of
// what the tabs and entry forms read, a queue for new entries, and patience.

/** How long Save waits for an answer before it leaves the entry to the queue. */
const PATIENCE_MS = 4000;
/** How long to wait before asking for a sign-in token again. */
const RETRY_MS = 5000;

const COPY = "copy";

interface Copy {
  userId: string;
  /** What each query returned, by `keyOf`. */
  // biome-ignore lint/suspicious/noExplicitAny: `version` keeps the shapes right.
  values: Record<string, any>;
  /** The build that wrote it. Another one may expect different fields. */
  version: string;
}

interface Options {
  /** What the device itself knows about its connection, if anything. */
  network?: {
    isDown: () => boolean;
    subscribe: (listener: () => void) => () => void;
  };
  storage: Storage;
  version: string;
}

type Query = Parameters<ConvexReactClient["watchQuery"]>[0];
type SetAuth = Parameters<ConvexReactClient["setAuth"]>;
type GetToken<O> = (options: O) => Promise<string | null>;

const wait = (ms: number) =>
  new Promise<undefined>((done) => {
    setTimeout(() => done(undefined), ms);
  });

/** Names a query's saved copy. Yesterday's accounts are better than none, so the
 * day doesn't count. */
const keyOf = (query: Query, args: object = {}) =>
  `${getFunctionName(query)} ${JSON.stringify({ ...args, today: undefined })}`;

/** Whether the sign-in service answered, and said no. */
const denied = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "status" in error &&
  typeof error.status === "number" &&
  error.status >= 400 &&
  error.status < 500 &&
  error.status !== 429;

export class OfflineClient extends ConvexReactClient {
  readonly outbox: ReturnType<typeof createOutbox>;
  readonly #listeners = new Set<() => void>();
  /** Queries that wait for sign-in. Convex would send them signed out. */
  readonly #held = new Set<() => void>();
  readonly #options: Options;
  #copy: Copy | undefined;
  /** Stops what runs while signed in. Missing until Convex confirms it. */
  #stops: (() => void)[] | undefined;
  #unanswered = false;
  #userId: string | undefined;

  constructor(url: string, options: Options) {
    super(url, { unsavedChangesWarning: false });
    this.#options = options;
    this.#copy = this.#readCopy();
    this.outbox = createOutbox(
      options.storage,
      async ({ entry, requestId, userId }) => {
        try {
          await this.mutation(api.transactions.save, { entry, requestId });
        } catch (error) {
          // Convex can send it after this person signed out.
          throw this.#stops && this.userId === userId
            ? error
            : new Interrupted();
        }
      }
    );
  }

  /** Whose entries this device shows. */
  get userId() {
    return this.#userId ?? this.#copy?.userId;
  }

  /** Whether there's enough saved to show the app before it connects. */
  readonly hasCopy = (userId?: string | null) =>
    this.#copy !== undefined && (!userId || userId === this.#copy.userId);

  /** Forgets what this person's screens showed. Entries still wait. */
  readonly forget = () => {
    this.#copy = undefined;
    try {
      this.#options.storage.set(COPY, "");
    } catch {
      // A full device must not stop someone from signing out.
    }
  };

  readonly isOffline = () => {
    if (this.#options.network?.isDown() || this.#unanswered) {
      return true;
    }
    const { connectionRetries, isWebSocketConnected } = this.connectionState();
    // One failure is normal when the app comes back into view.
    return !isWebSocketConnected && connectionRetries > 1;
  };

  /** Whether the server can take something now. */
  readonly isReady = () => this.#stops !== undefined && !this.isOffline();

  /** Starts a new connection, for when the device's network changed. Convex can
   * take a minute to notice that the old one is dead, and 24 seconds to try
   * again. Its methods for this are private, so tests check they're still there. */
  readonly reconnect = () => {
    const client: object = this;
    const { webSocketManager } = Reflect.get(client, "sync");
    webSocketManager.closeAndReconnect("NetworkChanged");
    webSocketManager.tryReconnectImmediately();
  };

  /** Calls back whenever `isOffline` may have changed. */
  readonly onStatus = (listener: () => void) => {
    const stops = [
      this.subscribeToConnectionState(listener),
      this.#options.network?.subscribe(listener),
    ];
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
      for (const stop of stops) {
        stop?.();
      }
    };
  };

  /** Asks for a sign-in token until there's an answer. Convex takes a failure
   * as signed out, and wouldn't ask again after reconnecting. */
  patiently<O>(getToken: GetToken<O>, userId?: string | null): GetToken<O> {
    this.#userId = userId ?? this.#userId;
    // Someone else signed in while this was still asking.
    const isLate = () => Boolean(userId) && userId !== this.#userId;
    const ask: GetToken<O> = async (options) => {
      try {
        const token = await getToken(options);
        if (isLate()) {
          return null;
        }
        this.#setUnanswered(false);
        return token;
      } catch (error) {
        if (denied(error) || isLate()) {
          return null;
        }
        this.#setUnanswered(true);
        await wait(RETRY_MS);
        return await ask(options);
      }
    };
    return ask;
  }

  /** Saves a new entry. Resolves once the server has it, or once it's safe on
   * this device while there's no answer. */
  readonly saveEntry = async (entry: NewEntry, requestId: string) => {
    const { userId } = this;
    if (!userId) {
      throw new ConvexError("Sign in to save this.");
    }
    const item = { entry, requestId, userId };
    const later = !this.isReady();
    try {
      this.outbox.add(item);
    } catch (error) {
      if (later) {
        throw error;
      }
      // No room on the device, but the server can still take it.
      await this.mutation(api.transactions.save, { entry, requestId });
      return;
    }
    if (later) {
      return;
    }
    const refused = await Promise.race([
      this.outbox.post(item),
      wait(PATIENCE_MS),
    ]);
    if (refused !== undefined) {
      // The form is still open, so it can be fixed there.
      this.outbox.drop(requestId);
      throw new ConvexError(refused);
    }
  };

  /** Sends a refused entry again. */
  readonly retry = (requestId: string) => {
    this.outbox.reopen(requestId);
    this.#sync();
  };

  override setAuth(...[fetchToken, onChange, onRefreshChange]: SetAuth) {
    super.setAuth(
      fetchToken,
      (signedIn) => {
        this.#setSignedIn(signedIn);
        onChange?.(signedIn);
      },
      onRefreshChange
    );
  }

  override clearAuth() {
    this.#setSignedIn(false);
    super.clearAuth();
  }

  override watchQuery<Q extends Query>(
    query: Q,
    ...rest: ArgsAndOptions<Q, WatchQueryOptions>
  ) {
    const watch = super.watchQuery(query, ...rest);
    const key = keyOf(query, rest[0]);
    return {
      ...watch,
      localQueryResult: () => {
        const live = watch.localQueryResult();
        return live === undefined ? this.#saved<Q>(key) : live;
      },
      onUpdate: (callback: () => void) => {
        if (this.#stops) {
          return watch.onUpdate(callback);
        }
        let stop: (() => void) | undefined;
        const start = () => {
          stop = watch.onUpdate(callback);
        };
        this.#held.add(start);
        return () => {
          this.#held.delete(start);
          stop?.();
        };
      },
    };
  }

  #saved<Q extends Query>(key: string): FunctionReturnType<Q> | undefined {
    return this.hasCopy(this.#userId) ? this.#copy?.values[key] : undefined;
  }

  #readCopy(): Copy | undefined {
    const { storage, version } = this.#options;
    let copy: Copy | null = null;
    try {
      copy = JSON.parse(storage.get(COPY) || "null");
    } catch {
      // The next one that loads replaces it.
    }
    return copy?.version === version ? copy : undefined;
  }

  #setSignedIn(signedIn: boolean) {
    if (signedIn === (this.#stops !== undefined)) {
      return;
    }
    if (!signedIn) {
      for (const stop of this.#stops ?? []) {
        stop();
      }
      this.#stops = undefined;
      return;
    }
    this.#stops = [this.onStatus(this.#sync), ...this.#keepCopy()];
    for (const start of this.#held) {
      start();
    }
    this.#held.clear();
    this.#sync();
  }

  #setUnanswered(unanswered: boolean) {
    if (unanswered !== this.#unanswered) {
      this.#unanswered = unanswered;
      for (const listener of this.#listeners) {
        listener();
      }
    }
  }

  /** Sends what's waiting, once there's a connection to send it on. Convex
   * would hold it in memory, and then nobody could delete it. */
  readonly #sync = () => {
    if (this.userId && this.isReady()) {
      this.outbox.flush(this.userId);
    }
  };

  /** Follows what the tabs and entry forms read, and saves it as it changes. */
  #keepCopy() {
    const { userId } = this;
    const day = { today: today() };
    const month = { month: day.today.slice(0, 7) };
    const watch = <Q extends Query>(query: Q, args: FunctionArgs<Q>) => ({
      key: keyOf(query, args),
      watch: super.watchQuery(query, args),
    });
    const watches = [
      watch(api.accounts.list, day),
      watch(api.budgets.list, day),
      watch(api.categories.list, {}),
      watch(api.todo.list, day),
      watch(api.transactions.list, month),
      watch(api.transactions.recent, {}),
      watch(api.transactions.summary, month),
    ];
    const keep = () => {
      const old = this.hasCopy(userId) ? this.#copy?.values : undefined;
      try {
        const values = Object.fromEntries(
          watches.map(({ key, watch: { localQueryResult } }) => [
            key,
            localQueryResult() ?? old?.[key],
          ])
        );
        if (userId) {
          this.#copy = { userId, values, version: this.#options.version };
          this.#options.storage.set(COPY, JSON.stringify(this.#copy));
        }
      } catch {
        // The live screens still work without a copy.
      }
    };
    return watches.map(({ watch: { onUpdate } }) => onUpdate(keep));
  }
}
