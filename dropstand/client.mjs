export function createClient({ apiUrl, fetcher = fetch }) {
  async function request(path, body) {
    const response = await fetcher(new URL(path, apiUrl), {
      method: body === undefined ? "GET" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
    const result = await response.json()
    if (!response.ok) throw new Error(result.error)
    return result
  }

  return {
    catalog: () => request("/v1/catalog"),
    openBasket: regionId => request("/v1/baskets", { regionId }),
    addItem: (id, optionId, quantity) => request("/v1/baskets/" + encodeURIComponent(id) + "/items", { optionId, quantity }),
    checkout: id => request("/v1/baskets/" + encodeURIComponent(id) + "/checkout", {}),
  }
}
