# DROPSTAND

DROPSTAND provides a versioned storefront API and a JavaScript client. Mount the Fetch-compatible handler in your HTTP application and supply your commerce backend URL and publishable store key.

```js
import { createDropstand } from "./dropstand/api.mjs"

export const handle = createDropstand({
  commerceUrl: process.env.COMMERCE_URL,
  publishableKey: process.env.STORE_KEY,
})
```

Pass incoming web-standard Request objects to `handle(request)` and return its Response. Configure the client with the URL of the application serving this handler.

```js
import { createClient } from "./dropstand/client.mjs"

const shop = createClient({ apiUrl: "https://shop.example.com" })
const catalog = await shop.catalog()
const basket = await shop.openBasket(regionId)
await shop.addItem(basket.id, catalog.items[0].options[0].id, 1)
```

| Endpoint | Operation |
| --- | --- |
| GET /v1/catalog | List products and their purchasable options. Accepts limit and offset. |
| POST /v1/baskets | Create a basket using regionId. |
| POST /v1/baskets/{id}/items | Add an option using optionId and quantity. |
| POST /v1/baskets/{id}/checkout | Complete a checkout-ready basket and return orderId. |

Supply a configured region and an available product option. Shipping selection and payment authorization currently require a separate integration before checkout. The client supports anonymous baskets.

License terms and attribution are included in [LICENSE](LICENSE) and [ENTERPRISE-LICENSE.md](ENTERPRISE-LICENSE.md).
