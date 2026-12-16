import { anyApi, httpActionGeneric as httpAction } from "convex/server";

const QUERIES = {
  changeset: anyApi.changesets.get, heads: anyApi.changesets.heads, tail: anyApi.changesets.tail,
  history: anyApi.changesets.history,
  tip: anyApi.editions.tip, kinds: anyApi.editions.kinds, page: anyApi.editions.page, bodies: anyApi.editions.bodies,
  published: anyApi.editions.published, edition: anyApi.editions.edition,
};
const MUTATIONS = {
  open: anyApi.changesets.open, stage: anyApi.changesets.stage, seal: anyApi.changesets.seal,
  promote: anyApi.changesets.promote, record: anyApi.editions.record, publish: anyApi.editions.publish,
  validate: anyApi.validate.batch,
};
const hash = async text => {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), n => n.toString(16).padStart(2, "0")).join("");
};

// The same bearer token as the mirror, and the same rule: named operations only, never generic dispatch.
export const evidence = httpAction(async (ctx, request) => {
  const token = process.env.ONCO_MIRROR_TOKEN;
  if (!token || token.length < 32 || await hash(request.headers.get("authorization") ?? "") !== await hash("Bearer " + token)) {
    return new Response(null, {status: 401});
  }
  const {op, args} = await request.json();
  if (Object.hasOwn(QUERIES, op)) return Response.json(await ctx.runQuery(QUERIES[op], args));
  if (Object.hasOwn(MUTATIONS, op)) return Response.json(await ctx.runMutation(MUTATIONS[op], args));
  return new Response(null, {status: 400});
});
