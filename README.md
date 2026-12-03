# Datacircle for Qwik

Find the best GTM APIs. We benchmark all the GTM APIs and we put the results on our website.

Our website: https://datacircle.dev

This package gives your Qwik app four hooks, a client and three components. The three components are `BestPlans`, `BestPlansTable` and `DatacircleCredit`. They call Datacircle's open API, https://api.datacircle.dev/v1. You need no key and no account.

| Hook | What you get | Call |
| --- | --- | --- |
| `useDatacircleApis()` | Every GTM API on Datacircle, with the API's slug, number of plans, number of providers and best plan | `GET /apis` |
| `useDatacircleBest(slug, { limit })` | One API's plans, sorted by score out of 100, best first. Each plan comes with a rank | `GET /apis/{slug}/best` |
| `useDatacirclePlans({ api, query, sort, limit, offset })` | Search plans by API, provider name or plan name. You can sort them by score, provider or price | `GET /plans` |
| `useDatacircleProvider(slug, { plans })` | The APIs a provider sells, and the provider's rank and plans on each API | `GET /providers/{slug}` |

## Install

```bash
npm install -D @datacircle/qwik
```

Install the package with `-D`. Qwik City needs Qwik packages in `devDependencies`. The package works with Qwik 1.4 and later versions of Qwik 1. You can use the package in Qwik City or in a Qwik app without Qwik City.

## Show the best plans

`BestPlans` shows an API's best plans as a table:

```tsx
import { component$ } from '@builder.io/qwik';
import { BestPlans } from '@datacircle/qwik';

export default component$(() => <BestPlans api="email-finder" limit={5} />);
```

The table shows each plan's rank, provider, name, score and price for 1,000 results. Each plan name links to the plan's page on datacircle.dev. A credit line under the table links to the page of the API's best plans. The server puts the table in the page's HTML. The browser calls the Datacircle API only when `api` or `limit` changes.

## Load the data in Qwik City

`DatacircleClient` has four methods, one for each API call. Use the client in a `routeLoader$`:

```tsx
// src/routes/index.tsx
import { component$ } from '@builder.io/qwik';
import { routeLoader$ } from '@builder.io/qwik-city';
import { BestPlansTable, DatacircleClient } from '@datacircle/qwik';

export const useBest = routeLoader$(() => new DatacircleClient().best('email-finder', { limit: 5 }));

export default component$(() => {
  const best = useBest();
  return <BestPlansTable best={best.value} />;
});
```

`BestPlansTable` and `DatacircleCredit` make no API call. The client works in `server$`, in `onGet` and in other server code. Outside Qwik, in a Node script, import the client from `@datacircle/qwik/client`.

The client's methods are `apis()`, `best(slug, { limit })`, `plans({ api, query, sort, limit, offset })` and `provider(slug, { plans })`. Each method takes the options of `fetch`, like `signal`, as a final argument.

## Use the hooks

```tsx
import { component$, Resource, useComputed$, useSignal } from '@builder.io/qwik';
import { formatPerThousand, useDatacirclePlans } from '@datacircle/qwik';

export default component$(() => {
  const api = useSignal('email-finder');
  const params = useComputed$(() => ({ api: api.value, sort: 'price' as const, limit: 5 }));
  const plans = useDatacirclePlans(params);

  return (
    <>
      <select bind:value={api}>
        <option value="email-finder">Email finders</option>
        <option value="phone-finder">Phone finders</option>
      </select>
      <Resource
        value={plans}
        onPending={() => <p>Loading…</p>}
        onRejected={(error) => <p>{error.message}</p>}
        onResolved={(found) => (
          <ol>
            {found.plans.map((plan, i) => (
              <li key={i}>
                <a href={plan.page}>{plan.provider} {plan.plan}</a>: {formatPerThousand(plan.perThousand)} per 1,000
              </li>
            ))}
          </ol>
        )}
      />
    </>
  );
});
```

Each hook returns a resource for Qwik's `<Resource>`. Call the hooks in a component's body.

- **useDatacircleApis()** lists every API on our sheet, with the best plan for each.
- **useDatacircleBest(slug, { limit })** gives one API's plans, best first. Set `slug` to an API's slug, like `email-finder`. Set `limit` from 1 to 50 plans. Leave `limit` out and you get 10.
- **useDatacirclePlans({ api, query, sort, limit, offset })** searches every plan. Set `api` to an API's slug or name. Set `query` to words that must all be in the provider name or the plan name, like `bright data`. Sort by `score`, `provider` or `price`. Set `limit` from 1 to 50. Leave `limit` out and you get 10. Set `offset` to the number of plans to skip.
- **useDatacircleProvider(slug, { plans })** gives one provider, like `bright-data`, with the provider's rank on each API. Set `plans` to `all` for every plan on each API. Set `plans` to `best` for the best plan alone. Set `plans` to `none` for no plans.

Pass a slug or the parameters as a value, a signal or a store. Change the signal and the hook calls the API again. For an empty slug, `useDatacircleBest` and `useDatacircleProvider` make no call and give `null`.

A server render waits for each answer and puts the answer in the page's HTML. In the browser, the hook calls the API again after a change to one of the hook's signals.

Hooks and components that ask for the same call share one call. The answer stays in memory for 5 minutes, on the server and in the browser. On the server, the 5 minute memory keeps your pages under the API's limit of 60 calls a minute. `forgetDatacircleAnswers()` drops every answer in memory.

## Credit

The API's data is under the CC BY 4.0 license. `<DatacircleCredit />` gives the credit: a link to https://datacircle.dev that says "Data from Datacircle". Set `href` to the data's source page, like `best.bestPage`. Set `text` to change the words of the link.

## Types

Each answer from the API has a TypeScript type. You can import the types:

```ts
import type { DatacircleApi, DatacirclePlan, DatacircleProvider } from '@datacircle/qwik';
```

Each plan comes with `provider`, `plan`, `rank`, `score` and `perThousand`, the price of 1,000 results in dollars. Plans hold `pay`, the price of the plan, and `currency`, the currency of `pay`. The `page` field holds the link to the plan's page on datacircle.dev. The `pricingPage` and `docs` fields link the provider's pages. Read what each key means at https://datacircle.dev/fields.

## Errors

On a refused call, `onRejected` gets a `DatacircleError`. `error.status` holds the status, like 404. `error.message` holds the API's words, like `no API has the slug nope`. The client's methods throw the same error. On a failed connection to the API, `error.status` is 0. On an error, `BestPlans` shows `error.message` in place of the table.

## Network

Each call is one HTTPS GET request to https://api.datacircle.dev/v1. The request holds only the call's parameters, and no key. The API takes up to 60 calls a minute from one IP address. After a 429, the client waits for the delay in the API's answer. The client waits 30 seconds at most. Then the client calls again once. A call fails after 30 seconds without an answer. The package keeps data only in memory.

To call the API through a proxy, pass `{ baseUrl: 'https://your-proxy.example/v1' }` as the last argument of any hook. `BestPlans` takes the same `baseUrl` option. `new DatacircleClient()` takes the same `baseUrl` option too.

## Links

- Datacircle: https://datacircle.dev
- The API: https://datacircle.dev/api
- The API's spec: https://api.datacircle.dev/v1/openapi.json
- What each key means: https://datacircle.dev/fields

MIT license.
