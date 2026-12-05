export function createDropstand({ commerceUrl, publishableKey, fetcher = fetch }) {
  const backend = new URL(commerceUrl)
  if (!publishableKey) throw new Error("A publishable key is required")

  return async function handle(request) {
    const url = new URL(request.url)
    const reply = (data, status = 200) => Response.json(data, { status })
    const invalid = () => reply({ error: "Invalid request" }, 400)
    let path, body, project
    const cart = /^\/v1\/baskets\/([a-zA-Z0-9_-]+)\/(items|checkout)$/.exec(url.pathname)
    try {
      if (request.method === "GET" && url.pathname === "/v1/catalog") {
        const query = new URLSearchParams({ fields: "id,title,handle,variants.id,variants.title" })
        for (const name of ["limit", "offset"]) {
          if (url.searchParams.has(name)) {
            const value = url.searchParams.get(name)
            if (!/^\d{1,6}$/.test(value)) return invalid()
            query.set(name, value)
          }
        }
        path = "/store/products?" + query
        project = ({ products, count }) => ({
          total: count,
          items: products.map(({ id, title, handle, variants }) => ({
            id, name: title, slug: handle,
            options: variants.map(({ id, title }) => ({ id, name: title })),
          })),
        })
      } else if (request.method === "POST" && url.pathname === "/v1/baskets") {
        const { regionId } = await request.json()
        if (typeof regionId !== "string" || !regionId.trim()) return invalid()
        path = "/store/carts"
        body = { region_id: regionId }
        project = basket
      } else if (request.method === "POST" && cart) {
        if (cart[2] === "items") {
          const { optionId, quantity } = await request.json()
          if (typeof optionId !== "string" || !optionId.trim() || !Number.isSafeInteger(quantity) || quantity < 1) return invalid()
          path = "/store/carts/" + cart[1] + "/line-items"
          body = { variant_id: optionId, quantity }
          project = basket
        } else {
          path = "/store/carts/" + cart[1] + "/complete"
          project = result => result.type === "order"
            ? reply({ orderId: result.order.id })
            : reply({ error: "Checkout requires attention" }, 409)
        }
      } else {
        return reply({ error: "Route not found" }, 404)
      }
    } catch {
      return invalid()
    }

    try {
      const response = await fetcher(new URL(path, backend), {
        method: request.method,
        headers: { "content-type": "application/json", "x-publishable-api-key": publishableKey },
        body: JSON.stringify(body),
        redirect: "error",
        signal: request.signal,
      })
      if (!response.ok) return reply({ error: "Commerce request failed" }, response.status)
      const result = project(await response.json())
      return result instanceof Response ? result : reply(result)
    } catch {
      return reply({ error: "Commerce service unavailable" }, 502)
    }
  }
}

function basket({ cart }) {
  return { id: cart.id, currency: cart.currency_code, total: cart.total }
}
