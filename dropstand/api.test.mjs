import assert from "node:assert/strict"
import test from "node:test"
import { createDropstand } from "./api.mjs"
import { createClient } from "./client.mjs"

test("client and gateway translate the shopping flow", async () => {
  const calls = []
  const responses = [
    { products: [{ id: "p", title: "Hat", handle: "hat", variants: [{ id: "v", title: "Blue" }] }], count: 1 },
    { cart: { id: "c", currency_code: "usd", total: 0 } },
    { cart: { id: "c", currency_code: "usd", total: 20 } },
    { type: "order", order: { id: "o" } },
  ]
  const handle = createDropstand({ commerceUrl: "https://commerce.test", publishableKey: "key",
    fetcher: async (url, init) => {
      assert.equal(init.headers["x-publishable-api-key"], "key")
      calls.push([init.method, url.pathname, init.body && JSON.parse(init.body)])
      return Response.json(responses.shift())
    },
  })
  const client = createClient({ apiUrl: "https://shop.test", fetcher: (url, init) => handle(new Request(url, init)) })
  assert.equal((await client.catalog()).items[0].options[0].name, "Blue")
  const cart = await client.openBasket("region")
  assert.equal((await client.addItem(cart.id, "v", 1)).total, 20)
  await assert.rejects(client.addItem(cart.id, "v", -1), /Invalid request/)
  assert.deepEqual(await client.checkout(cart.id), { orderId: "o" })
  assert.deepEqual(calls, [
    ["GET", "/store/products", undefined],
    ["POST", "/store/carts", { region_id: "region" }],
    ["POST", "/store/carts/c/line-items", { variant_id: "v", quantity: 1 }],
    ["POST", "/store/carts/c/complete", undefined],
  ])
})
