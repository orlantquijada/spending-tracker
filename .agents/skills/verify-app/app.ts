#!/usr/bin/env bun
import { spawn } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { $ } from "bun";
import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";
import { loadSample } from "./sample.ts";
import { env, ROOT, testUser } from "./session.ts";

const HELP = `Runs Spending Tracker signed in as a test user. Run it from any checkout.

  database              Give this worktree its own test database, for 5 days
  up                    Start the web app, and print its address
  android <serial>      Start Metro, and connect an emulator to it. Needs \`up\`
  doctor                Check that this run is safe and ready to drive
  sample                Fill an empty test user with the household in sample.md
  query <name> [args]   Read what's saved, such as: query categories:list
  down                  Stop what this checkout started. Keeps .verify/evidence

VERIFY_USER=<name> picks the test user. A new name starts with no data.`;

const DIR = path.join(ROOT, ".verify");
const STATE = path.join(DIR, "state.json");
const APP_ID = "com.orlan.spendingtracker";
const APK = "apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk";

interface Running {
  pid: number;
  port: number;
}
interface State {
  metro?: Running;
  user: string;
  web: Running;
}

const load = (): State | undefined =>
  existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : undefined;
const save = (state: State) => writeFileSync(STATE, JSON.stringify(state));
const address = ({ port }: Running) => `http://localhost:${port}`;

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function alive({ pid }: Running) {
  try {
    return process.kill(pid, 0);
  } catch {
    return false;
  }
}

async function answers(server: Running, page: string) {
  const signal = AbortSignal.timeout(5000);
  const response = await fetch(address(server) + page, { signal }).catch(() => null);
  return response?.ok ?? false;
}

function running() {
  const state = load();
  return state && alive(state.web) ? state : fail("Not running. Run: up");
}

function freePort() {
  const server = Bun.serve({ fetch: () => new Response(), port: 0 });
  const { port } = server;
  server.stop(true);
  return port as number;
}

// Its own process group, so `down` stops only this and its children.
async function start(
  name: string,
  cwd: string,
  command: string[],
  port: number,
  ready: string,
  extra: Record<string, string> = {}
): Promise<Running> {
  const log = path.join(DIR, `${name}.log`);
  const output = openSync(log, "w");
  const child = spawn("bunx", command, {
    cwd: path.join(ROOT, cwd),
    detached: true,
    env: { ...process.env, ...extra },
    stdio: ["ignore", output, output],
  });
  child.unref();
  const server = { pid: child.pid as number, port };
  for (let tries = 0; tries < 120 && alive(server); tries += 1) {
    if (await answers(server, ready)) {
      return server;
    }
    await Bun.sleep(500);
  }
  stop(server);
  return fail(`${name} didn't start. Last lines of ${log}:\n${readFileSync(log, "utf8").slice(-1500)}`);
}

function stop(server?: Running, signal: NodeJS.Signals = "SIGTERM") {
  if (server && alive(server)) {
    process.kill(-server.pid, signal);
  }
}

async function mainCheckout() {
  const list = await $`git worktree list --porcelain`.cwd(ROOT).text();
  return list.split("\n")[0].replace("worktree ", "");
}

// Git doesn't copy ignored files to a new worktree, so take the main one's.
async function copyEnv() {
  const main = await mainCheckout();
  for (const file of [
    ".env.local",
    ".env.clerk.local",
    "apps/web/.env.local",
    "apps/mobile/.env.local",
  ]) {
    const [from, to] = [path.join(main, file), path.join(ROOT, file)];
    if (!existsSync(to)) {
      if (!existsSync(from)) {
        fail(`${from} is missing. SKILL.md says what goes in it.`);
      }
      copyFileSync(from, to);
    }
  }
}

// Agents that share a database replace each other's functions.
async function database() {
  if ((await mainCheckout()) === ROOT) {
    fail("Run this in a worktree. The main checkout keeps the shared one.");
  }
  await copyEnv();
  // Bun loads the old database's name from .env.local, which would win over the new one.
  Reflect.deleteProperty(process.env, "CONVEX_DEPLOYMENT");
  const convex = (...args: string[]) => $`bunx convex ${args}`.cwd(ROOT);
  const issuer = await convex("env", "get", "CLERK_JWT_ISSUER_DOMAIN").text();
  const name = `dev/${path.basename(ROOT)}`;
  await convex(
    ...["deployment", "create", name, "--type", "dev"],
    ...["--expiration", "in 5 days", "--select"]
  );
  const url = env(".env.local", "CONVEX_URL");
  for (const app of ["web", "mobile"]) {
    const file = path.join(ROOT, "apps", app, ".env.local");
    const text = readFileSync(file, "utf8");
    writeFileSync(file, text.replace(/(?<=_CONVEX_URL=).*/u, url));
  }
  await convex("env", "set", "CLERK_JWT_ISSUER_DOMAIN", issuer.trim());
  await convex("dev", "--once");
}

async function up() {
  const old = load();
  if (old && alive(old.web)) {
    return console.log(`Already running: ${address(old.web)}`);
  }
  // It would ask the old address for its token.
  stop(old?.metro);
  await copyEnv();
  mkdirSync(path.join(DIR, "evidence"), { recursive: true });
  const port = freePort();
  const config = path.join(import.meta.dirname, "vite.config.ts");
  const web = await start(
    "web",
    "apps/web",
    ["vite", "--configLoader", "runner", "--config", config, "--port", `${port}`],
    port,
    "/__token"
  );
  save({ user: testUser(), web });
  await doctor();
}

async function android(serial?: string) {
  if (!serial) {
    fail("Which emulator? Run: adb devices");
  }
  const state = running();
  if (!(state.metro && (await answers(state.metro, "/status")))) {
    // One that hangs ignores a polite stop, and keeps its memory.
    stop(state.metro, "SIGKILL");
    const port = freePort();
    const metro = await start(
      "metro",
      "apps/mobile",
      ["expo", "start", "--port", `${port}`, "--dev-client"],
      port,
      "/status",
      {
        EXPO_OVERRIDE_METRO_CONFIG: path.join(import.meta.dirname, "metro.config.js"),
        EXPO_PUBLIC_VERIFY_CONVEX_URL: env("apps/mobile/.env.local", "EXPO_PUBLIC_CONVEX_URL"),
        EXPO_PUBLIC_VERIFY_TOKEN_URL: `${address(state.web)}/__token`,
        EXPO_PUBLIC_VERIFY_USER: state.user,
      }
    );
    state.metro = metro;
    save(state);
  }
  const { metro, web } = state;
  const home = process.env.ANDROID_HOME ?? `${process.env.HOME}/Library/Android/sdk`;
  const adb = `${home}/platform-tools/adb`;
  for (const { port } of [metro, web]) {
    await $`${adb} -s ${serial} reverse tcp:${port} tcp:${port}`.quiet();
  }
  const apk = process.env.VERIFY_APK ?? path.join(ROOT, APK);
  if (existsSync(apk)) {
    await $`${adb} -s ${serial} install -r ${apk}`.quiet();
  } else if (!(await $`${adb} -s ${serial} shell pm path ${APP_ID}`.nothrow().text())) {
    fail(`The app isn't installed, and there's no ${APK}. SKILL.md says how to build it.`);
  }
  // The last two keep the developer menu and its floating button off the screen.
  const query = `url=${encodeURIComponent(address(metro))}&disableAutoLaunch=1&disableFab=1`;
  console.log(`Ready. Open it with:
  agent-device open ${APP_ID} "exp+spending-tracker://expo-development-client/?${query}"`);
}

async function client(state: State) {
  const response = await fetch(`${address(state.web)}/__token`);
  const jwt = await response.text();
  if (!response.ok) {
    fail(jwt);
  }
  const convex = new ConvexHttpClient(env("apps/web/.env.local", "VITE_CONVEX_URL"));
  convex.setAuth(jwt);
  return convex;
}

const read = async (state: State, name: string, args = "{}") =>
  (await client(state)).query(makeFunctionReference<"query">(name), JSON.parse(args));

function checkDatabase() {
  const deployment = env(".env.local", "CONVEX_DEPLOYMENT");
  const url = env("apps/web/.env.local", "VITE_CONVEX_URL");
  const [kind, name] = deployment.split(":");
  if (kind !== "dev" || !url.includes(`//${name}.`)) {
    fail(`Not the development database: ${deployment}, ${url}`);
  }
  return deployment;
}

async function sample() {
  const state = running();
  checkDatabase();
  await loadSample(await client(state)).catch((error) => fail(String(error)));
  console.log(`${state.user} now has the household in sample.md`);
}

async function doctor() {
  const state = running();
  const deployment = checkDatabase();
  if (!(await fetch(address(state.web))).ok) {
    fail(`The web app isn't answering. See ${DIR}/web.log`);
  }
  await read(state, "categories:list");
  const commit = await $`git log -1 --format=%h`.cwd(ROOT).text();
  const changes = await $`git status --short`.cwd(ROOT).text();
  console.log(`Web:      ${address(state.web)}
Metro:    ${state.metro && alive(state.metro) ? address(state.metro) : "not running"}
Code:     ${commit.trim()}${changes ? " with local changes" : ""}
Database: ${deployment}
User:     ${state.user}
Evidence: ${DIR}/evidence`);
}

function down() {
  const state = load();
  stop(state?.metro);
  stop(state?.web);
  rmSync(STATE, { force: true });
  console.log(`Stopped. Evidence is still in ${DIR}/evidence`);
}

const [command, ...args] = process.argv.slice(2);
switch (command) {
  case "database":
    await database();
    break;
  case "up":
    await up();
    break;
  case "android":
    await android(args[0]);
    break;
  case "doctor":
    await doctor();
    break;
  case "sample":
    await sample();
    break;
  case "query":
    console.log(JSON.stringify(await read(running(), args[0], args[1]), null, 2));
    break;
  case "down":
    down();
    break;
  default:
    console.log(HELP);
}
