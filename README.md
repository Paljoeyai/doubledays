# DoubleDays

Public page: https://doubledays.rootable.io
Edit the goods: https://doubledays.rootable.io/admin

## Setup

Cloudflare deploys this repository as the Worker named `doubledays`. The build command is empty. The deploy command is `npx wrangler deploy`.

The Worker needs a secret named `ADMIN_PASSWORD`. Set it in Cloudflare under the Worker's Settings, then Variables and Secrets. Never put the password in this repository.

## Everyday use

Go to `/admin` and sign in. Add items, set prices, mark items sold out or hidden, change the order, then tap Save changes. The page updates within a minute.

To sign everyone out, change `ADMIN_PASSWORD`.

## Menu Epilogue

Past recipes live at https://doubledays.rootable.io/epilogue. Edit them at `/admin/epilogue`. Recipes with the same drawer name share a drawer. In `/admin`, "Copy to Epilogue" starts a recipe from a menu item.

## Change the design

Edit the files in `src`, run `python3 src/build.py`, then commit. Do not edit `worker.js` by hand.
