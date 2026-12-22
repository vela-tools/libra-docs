import type { Layer } from './index';

// The request path as 1.0.0-beta.3 documents it. A page passes these to
// LayerFlow as `rows`. A later version whose path is the same can pass them
// too, and one whose path differs gets a file of its own, so that no published
// page changes with it.
export const rows: Layer[] = [
  {
    kind: 'wrapper',
    row: 1,
    name: 'CORS',
    caption:
      'Answers a preflight without waking anything below it.',
  },
  {
    kind: 'wrapper',
    row: 2,
    name: 'Request id, tracing',
    caption:
      'Discards any x-request-id the caller sent and mints one, which the audit record below carries and the response returns, so a caller\'s report finds its audit line.',
  },
  {
    kind: 'wrapper',
    row: 3,
    name: 'Metrics',
    caption:
      'Outermost measurement, so a timing covers every layer below. The probes and the metrics path itself are excluded, so watching Libra does not become the traffic being watched.',
  },
  {
    kind: 'stage',
    row: 4,
    name: 'Audit',
    caption:
      'Outermost of the proxied stack, above everything that can refuse, so a 401, a 403 or a 413 is on the record as well as a success. The layers below tell it who the caller was through the slot it inserts.',
  },
  {
    kind: 'stage',
    row: 5,
    name: 'HEAD as GET',
    caption:
      'Below audit, which records the method the caller sent, and above everything else, so no layer below meets a HEAD. A HEAD asks for the status and headers of the GET to the same target. It travels on as that GET, every layer below handles it as one, and the body is dropped here on the way back. Forwarded as itself, it would come back without a body, and its status and headers would tell the caller what the GET withholds.',
  },
  {
    kind: 'stage',
    row: 6,
    name: 'Error handling',
    caption:
      'Turns any refusal below into an RFC 9457 response, so nothing below has to know how one is rendered.',
  },
  {
    kind: 'stage',
    row: 7,
    name: 'In-flight ceiling',
    caption:
      'Immediately below the error handler, so a refusal over the ceiling renders as a problem response, and above everything that reads a body or waits on the broker, so it bounds the memory and broker pins a request costs. Proxied traffic only, because a shared ceiling would lock the operator out of the management routes during the incident the ceiling exists for.',
    refuse: '503 over the ceiling',
  },
  {
    kind: 'stage',
    row: 8,
    name: 'Upstream timeout',
    caption:
      'Bounds the whole request, so one hung broker cannot pin connections until the proxy stops serving.',
    refuse: '504 when the broker does not answer',
  },
  {
    kind: 'stage',
    row: 9,
    name: 'Payload limit',
    caption:
      'Before any body is read.',
    refuse: '413 over the limit',
  },
  {
    kind: 'stage',
    row: 10,
    name: 'Identity header stripping',
    caption:
      'Before anything can read or write an X-Auth-* header. A forged one must not survive to a point where something believes it. The sweep and the propagation read one shared list of names, so the two directions cannot drift.',
  },
  {
    kind: 'stage',
    row: 11,
    name: 'Method override refusal',
    caption:
      'Refuses a request carrying X-HTTP-Method-Override, X-HTTP-Method or X-Method-Override, before anything classifies the request by its method. Each asks a later hop to run the request as another method than the one Libra judged.',
    refuse: '400 for a header asking for another method',
  },
  {
    kind: 'stage',
    row: 12,
    name: 'Security headers',
    caption:
      'Applied to the response on the way back.',
  },
  {
    kind: 'stage',
    row: 13,
    name: 'Tenant resolution',
    caption:
      'Decides which tenant, from NGSILD-Tenant, and whether the request may be anonymous at all. An empty or repeated header is refused rather than resolved.',
  },
  {
    kind: 'stage',
    row: 14,
    name: 'Authentication',
    caption:
      'Hands the credential to the one authenticator that recognizes it, and produces the identity the policy engine sees. The Authorization header is removed here, so the broker never receives an API key or a token.',
    refuse: '401 with no usable credential',
  },
  {
    kind: 'stage',
    row: 15,
    name: 'Operation classification',
    caption:
      'Classifies the method and path into one NGSI-LD operation, once, into request extensions. Below authentication, so a caller with no acceptable credential learns nothing about which paths exist. A method or path no two hops would read alike is refused, so nothing unclassifiable travels further. So is a method NGSI-LD defines no operation for on a collection, with 405 and an Allow header naming the methods that collection takes: PUT or PATCH on /entities, anything but a read or a POST on /temporal/entities, /subscriptions, /csourceRegistrations and /csourceSubscriptions, and anything but a POST on a batch endpoint. On a collection the method is what tells the operations apart, a create from a purge on /entities, and a method with no operation there has no rules to be judged by.',
    refuse: '404 outside the NGSI-LD API, 405 for a method the collection does not take',
  },
  {
    kind: 'stage',
    row: 16,
    name: 'Query parsing',
    caption:
      'Parses the query string, once, into request extensions. A repeated parameter, one spelled in two cases, or one that does not decode is refused. A layer that narrows the query writes the stored parameters and the request target together, so the next layer reads the query the broker will be sent.',
    refuse: '400 for a query it cannot read one way',
  },
  {
    kind: 'stage',
    row: 17,
    name: 'Context resolution',
    caption:
      'Resolves the request\'s @context, once, into request extensions, from the inline member or the Link header, never both. The two channels are mutually exclusive by content type, and a request that mixes them is refused rather than resolved. Reading the body here is what makes one parse serve authorization and every enforcement layer below. With the context resolved, it refuses a body that writes a member NGSI-LD defines under any other name than its term, because every layer below reads a member by its name and the broker reads it by its meaning.',
    refuse: '400 for a context or a body it cannot read one way',
  },
  {
    kind: 'stage',
    row: 18,
    name: 'Representation resolution',
    caption:
      'Reads the Accept (every field line, combined into one list as the broker combines them), the options and the format the caller sent, once, into request extensions. Everything below that rewrites or filters a response reads the answer rather than parsing the header again.',
  },
  {
    kind: 'stage',
    row: 19,
    name: 'Linked entity resolution',
    caption:
      'Reads what the request asks for in Linked Entity Retrieval (NGSI-LD 4.5.23), from the query string, a Query body or a subscription, once, into request extensions. Directly above authorization, its first reader: a join touches entities of types the request never names. Every enforcement layer below judges a join answer by the same reading. It refuses only a selector it cannot read.',
  },
  {
    kind: 'decision',
    row: 20,
    name: 'Authorization',
    caption:
      'Evaluates the policy set and produces the decision every layer below reads.',
    tag: 'The decision',
    refuse: '403 when no policy allows it',
  },
  {
    kind: 'slot',
    row: 21,
    name: 'Layers a binary adds',
    caption:
      'Below authorization, so whatever answers from memory, such as a cache, answers a request that has already been authenticated and authorized. Empty in the binary this repository builds.',
    tag: 'Extension point',
  },
  {
    kind: 'stage',
    row: 22,
    name: 'Registration disclosure',
    caption:
      'A registration reader who may not also write registrations is not shown what a registration carries for its source, so no caller reads contextSourceInfo out of the tenant\'s topology. A caller who could not read every registration of the tenant whole, as authorization decided, is answered without the broker\'s NGSILD-Warning headers, which name registrations.',
    tag: 'Enforcement',
  },
  {
    kind: 'stage',
    row: 23,
    name: 'Aggregation enforcement',
    caption:
      'Narrows an aggregated read to the methods, the period and the window grid the decision allows. The temporal layer below it then narrows the window onto that grid.',
    tag: 'Enforcement',
  },
  {
    kind: 'stage',
    row: 24,
    name: 'Time enforcement',
    caption:
      'Intersects the request\'s temporal window with the restriction\'s, narrows timeAt, endTimeAt and temporalQ, and removes from a temporal answer the sub-attributes dated outside the window. On a current-state read under values-in-window it filters the answer\'s attribute instances.',
    tag: 'Enforcement',
  },
  {
    kind: 'stage',
    row: 25,
    name: 'Visible paging',
    caption:
      'Under a restriction that withholds results, pages a query, or a registration listing, over the results the caller may see. Libra reads a window of the broker\'s results from the first, always the same size for a given offset and limit, through the three layers below, which withhold, and answers with the visible results of the page asked for, with its own links to the pages around it. Above those three, so it pages over what they leave.',
    tag: 'Enforcement',
    refuse: '403 for a page with more than 50 withheld results before its end, 400 past the 1000th result',
  },
  {
    kind: 'stage',
    row: 26,
    name: 'Attribute enforcement',
    caption:
      'Narrows attrs and the projections of a batch query, and filters the response body, because attrs is a hint a broker may ignore and an omit list cannot be written as a selector at all.',
    tag: 'Enforcement',
  },
  {
    kind: 'stage',
    row: 27,
    name: 'Scope enforcement',
    caption:
      'Narrows scopeQ to what the decision allows, judges an entity addressed by identifier through a pre-flight, filters the scope member down to what is allowed, and holds writes to scope-on-write.',
    tag: 'Enforcement',
  },
  {
    kind: 'stage',
    row: 28,
    name: 'Type enforcement',
    caption:
      'Narrows the type selection to what the decision allows, pre-flights entities the request does not name a type for, refuses a create of a forbidden type, and holds writes to type-on-write.',
    tag: 'Enforcement',
  },
  {
    kind: 'stage',
    row: 29,
    name: 'Identity propagation',
    caption:
      'The only place an X-Auth-* header is written. Every entry is written or removed on every request, so nothing a caller sent survives in one by accident.',
  },
  {
    kind: 'exit',
    row: 30,
    name: 'Proxy',
    caption:
      'To the broker. Hop-by-hop headers are stripped in both directions. NGSILD-Tenant and the X-Auth-* set are protected end to end. On the way back, Server, X-Powered-By and Set-Cookie are removed, and a Location, Content-Location or Link target that points into the broker is rewritten, so the answer never carries the broker\'s address.',
  },
];
