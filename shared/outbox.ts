import type { FunctionArgs } from "convex/server";
import { ConvexError } from "convex/values";
import type { api } from "../convex/_generated/api";
import type { AccountType } from "./accounts";
import { errorMessage } from "./errors";
import type { ListRow } from "./transactions";

// New entries wait here, on the device, until the server has them. The server
// saves each `requestId` once, so sending one again is always safe.

/** Text the device keeps. `set` throws when it can't. */
export interface Storage {
  get: (name: string) => string | null;
  set: (name: string, text: string) => void;
}

type Save = FunctionArgs<typeof api.transactions.save>;
export type NewEntry = Save["entry"];

interface Kept extends Save {
  /** Why the server said no. It isn't sent again until someone asks. */
  refused?: string;
  userId: string;
}
export interface Waiting extends Kept {
  /** On its way, so it's too late to delete it here. */
  sending: boolean;
}

/** How entries reach the server. */
interface Server {
  /** Whether it can take one now. */
  isReady: () => boolean;
  /** Resolves when Save has waited long enough for an answer. */
  patience: () => Promise<undefined>;
  send: (item: Kept) => Promise<unknown>;
}

/** Sending stopped for a reason that isn't about the entry. */
export class Interrupted extends Error {}

const NAME = "outbox";

function parse(text: string | null): Kept[] {
  try {
    const items = JSON.parse(text || "[]");
    return Array.isArray(items) ? items : [];
  } catch {
    // One bad file must not stop the app from opening.
    return [];
  }
}

export function createOutbox(
  storage: Storage,
  { isReady, patience, send }: Server
) {
  const listeners = new Set<() => void>();
  const sending = new Set<string>();
  // Read each time, because another tab may have changed it.
  const read = () => parse(storage.get(NAME));
  const view = () =>
    read().map((item) => ({ ...item, sending: sending.has(item.requestId) }));
  let shown: Waiting[] = view();
  const show = () => {
    shown = view();
    for (const listener of listeners) {
      listener();
    }
  };
  const write = (items: Kept[]) => {
    storage.set(NAME, JSON.stringify(items));
    show();
  };
  const without = (requestId: string) =>
    read().filter((item) => item.requestId !== requestId);

  /** Sends one. Resolves with the server's reason if it said no. */
  const post = async (item: Kept) => {
    const { requestId } = item;
    let saved = false;
    let refused: string | undefined;
    sending.add(requestId);
    show();
    try {
      await send(item);
      saved = true;
    } catch (error) {
      if (!(error instanceof Interrupted)) {
        refused = errorMessage(error, "Something went wrong. Try again.");
      }
    }
    sending.delete(requestId);
    try {
      write(
        saved
          ? without(requestId)
          : read().map((other) =>
              other.requestId === requestId ? { ...other, refused } : other
            )
      );
    } catch {
      // No room to note it, so it's sent again later, which is safe.
      show();
    }
    return refused;
  };

  return {
    drop: (requestId: string) => {
      // Too late once it's on its way: it would save anyway.
      if (!sending.has(requestId)) {
        write(without(requestId));
      }
    },
    /** Sends everything of this person's that isn't refused or on its way, once
     * there's a connection to send it on. Convex would hold it in memory, and
     * then nobody could delete it. */
    flush: (userId: string) => {
      if (!isReady()) {
        return;
      }
      for (const item of read()) {
        if (
          item.userId === userId &&
          item.refused === undefined &&
          !sending.has(item.requestId)
        ) {
          // A failure stays on the entry, where the person sees it.
          void post(item);
        }
      }
    },
    list: () => shown,
    /** Shows what another tab changed. */
    refresh: show,
    /** Sends a refused one again, now or once there's a connection. */
    retry: (requestId: string) => {
      const items = read().map((item) =>
        item.requestId === requestId ? { ...item, refused: undefined } : item
      );
      write(items);
      const again = items.find((item) => item.requestId === requestId);
      if (again && isReady() && !sending.has(requestId)) {
        void post(again);
      }
    },
    /** Saves a new one. Resolves once the server has it, or once it's safe on
     * this device while there's no answer. */
    save: async (item: Kept) => {
      const later = !isReady();
      try {
        write([...without(item.requestId), item]);
      } catch (error) {
        if (later) {
          throw error;
        }
        // No room on the device, but the server can still take it.
        await send(item);
        return;
      }
      if (later) {
        return;
      }
      const refused = await Promise.race([post(item), patience()]);
      if (refused !== undefined) {
        // The form is still open, so it can be fixed there.
        write(without(item.requestId));
        throw new ConvexError(refused);
      }
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** A waiting entry as a row in a list. A transfer shows as money out, unless
 * it's for a goal, which is the only one it changes. */
export function toRow(
  { entry, requestId }: Waiting,
  accounts: { _id: string; type: AccountType }[]
): ListRow {
  const { amount, date, note } = entry;
  const row = { _id: requestId, date, note };
  if (entry.kind !== "transfer") {
    return {
      ...row,
      accountId: entry.accountId,
      amount: entry.kind === "spending" ? 0 - amount : amount,
      categoryId: entry.categoryId,
      kind: entry.kind,
      subcategoryId: entry.subcategoryId,
    };
  }
  const { from, kind, to } = entry;
  return accounts.some(({ _id, type }) => _id === to && type === "goal")
    ? { ...row, accountId: to, amount, kind, otherAccountId: from }
    : { ...row, accountId: from, amount: 0 - amount, kind, otherAccountId: to };
}

const countEntries = (n: number) => (n === 1 ? "1 entry" : `${n} entries`);

/** What the tabs say about the connection and what's waiting, if anything. */
export function offlineNotice(offline: boolean, waiting: Waiting[]) {
  const refused = waiting.filter((item) => item.refused !== undefined).length;
  if (refused > 0) {
    return {
      detail: "Tap to see why.",
      late: true,
      title: `${countEntries(refused)} couldn't be saved`,
    };
  }
  if (!offline) {
    return;
  }
  return {
    detail:
      waiting.length > 0
        ? `${countEntries(waiting.length)} will save when you're back online.`
        : "You can still add spending, income, and transfers.",
    late: false,
    title: "You're offline",
  };
}

/** Why an entry was refused. "Not found" doesn't help without the form. */
export const refusedText = (refused: string) =>
  refused === "Not found"
    ? "Its category or account was deleted. Delete this entry, then log it again."
    : refused;

export const signOutText = (waiting: number) =>
  waiting === 0
    ? "Your data stays saved. Sign in again to see it."
    : `${countEntries(waiting)} can't save until you sign in on this phone again. Everything else is already saved.`;
