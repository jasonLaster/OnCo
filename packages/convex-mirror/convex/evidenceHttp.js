import { anyApi, httpActionGeneric as httpAction } from "convex/server";
import { allowed, granted, needed, OPERATIONS } from "./lib/auth.js";

const QUERIES = {
  changeset: anyApi.changesets.get, heads: anyApi.changesets.heads, tail: anyApi.changesets.tail,
  history: anyApi.changesets.history, live: anyApi.changesets.live, group: anyApi.changesets.group,
  identities: anyApi.changesets.identities,
  revs: anyApi.changesets.revs, review: anyApi.changesets.review,
  tip: anyApi.editions.tip, kinds: anyApi.editions.kinds, page: anyApi.editions.page, bodies: anyApi.editions.bodies,
  published: anyApi.editions.published, edition: anyApi.editions.edition,
};
const MUTATIONS = {
  open: anyApi.changesets.open, stage: anyApi.changesets.stage, seal: anyApi.changesets.seal,
  promote: anyApi.changesets.promote, record: anyApi.editions.record, publish: anyApi.editions.publish,
  validate: anyApi.validate.batch,
};
for (const op of [...Object.keys(QUERIES), ...Object.keys(MUTATIONS)]) {
  if (!Object.hasOwn(OPERATIONS, op)) throw Error("No scope is declared for " + op);
}

// Named operations only, never generic dispatch, and each behind the scope lib/auth.js gives it. An unknown
// token is 401 whatever it asks for; a known one asking beyond its scope is 403 and is told which scope it lacks.
export const evidence = httpAction(async (ctx, request) => {
  const scopes = await granted(request.headers.get("authorization"), process.env);
  if (!scopes) return new Response(null, {status: 401});
  const {op, args} = await request.json();
  const needs = needed(op, args);
  if (!needs) return new Response(null, {status: 400});
  if (!allowed(scopes, needs)) return Response.json({error: "scope", op, needs}, {status: 403});
  if (Object.hasOwn(QUERIES, op)) return Response.json(await ctx.runQuery(QUERIES[op], args));
  return Response.json(await ctx.runMutation(MUTATIONS[op], args));
});
