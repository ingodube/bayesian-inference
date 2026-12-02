import { WebR, ChannelType } from "webr";
import type { Request, Result, CurveRequest, CurveResult } from "./types";
import { latestQueue } from "./latest-queue.mjs";
import { curveInput } from "./r-input.mjs";
const base = import.meta.env.BASE_URL;
let runtime: WebR | undefined;
let loading: Promise<WebR> | undefined;
async function load() {
  const epoch = generation;
  if (!loading)
    loading = (async () => {
      const r = new WebR({
        baseUrl: new URL(`${base}vendor/webr/`, location.origin).href,
        channelType: ChannelType.PostMessage,
        interactive: false,
      });
      runtime = r;
      await r.init();
      const response = await fetch(`${base}engine.R`);
      if (!response.ok)
        throw new Error("Could not load the R statistical kernel.");
      await r.evalRVoid(await response.text());
      return r;
    })().catch((e) => {
      if (epoch === generation) loading = undefined;
      throw e;
    });
  return loading;
}
let execution: Promise<unknown> = Promise.resolve();
let generation = 0;
function evaluate(request: Request | CurveRequest, method: "run_json" | "plot_json") {
  const epoch = generation;
  const job = execution.catch(() => {}).then(async () => {
    if (epoch !== generation) throw Error("The R engine was restarted.");
    const r = await load();
    if (epoch !== generation) throw Error("The R engine was restarted.");
    const shelter = await new r.Shelter();
    try {
      const input = await new shelter.RList((method === "plot_json" ? curveInput(request) : request) as any);
      // Bind data as an R object. User values never become executable R source.
      await r.objs.globalEnv.bind("lab_request", input);
      const value = await shelter.evalR(`${method}(lab_request)`);
      const json = await (value as any).toString();
      return JSON.parse(json);
    } finally {
      await shelter.purge();
    }
  });
  execution = job;
  return job;
}
const createScheduler = () => latestQueue((request: Request): Promise<Result> => evaluate(request, "run_json"));
export const createCurveEvaluator = () => latestQueue((request: CurveRequest): Promise<CurveResult> => evaluate(request, "plot_json"));
let schedule = createScheduler();
export function compute(request: Request): Promise<Result> {
  return schedule(request);
}
export function restartEngine() {
  generation++;
  schedule.cancel();
  try {
    runtime?.close();
  } finally {
    runtime = undefined;
    loading = undefined;
    execution = Promise.resolve();
    schedule = createScheduler();
  }
}
