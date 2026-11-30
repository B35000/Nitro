# Nitro E5 Content Accelerator Network

This is the official repository for the Nitro E5 Content Accelerator Network. This project is meant to help cache and serve conent such as event data, uploaded files and posts, and serve as an api enpoint for various functions that cannot be done on-chain or on the client side.

### Getting Started

You will need [deno](https://deno.com/) installed on your computer for this to work. After downloading and unzipping the project, run `deno install` to install all the packages that are used. [pm2](https://pm2.io) is used for the projects deno runtime process management and tracking.

### Running the project

Once all the dependencies are installed, youll need to declare a `.env` file with a backup key named `SECRET_KEY` which looks something like this:

```
SECRET_KEY=eeeeeArPOmnFJlPgAyT2x7IXU4YIMHekKyL0geeeee
```

In truth you can configure your secret key to be anything you want, there isn't a particular way it should look. Other `.env` values you should set include:
```
SECRET_KEY
ENDPOINT_URL
EXCHANGE_RATES_KEY
EMAIL_ADDRESS
VAPID_PUBLIC_KEY
VAPID_PRIVATE_KEY
COINGECKO_API_KEY
```

These values can be obtained from their respective service providers, as well as values you create on your own. Once this is done, you can start the node by running `sudo pm2 start ecosystem.config.cjs` if youre using [pm2](https://pm2.io) or `deno server.cjs` if youre debugging. The server runs on port 3000 by default, so if you're configuring nginx to expose it to e, you need to configure it with value.  

### Managing the API

When the node is started, youll need to obtain the nodes backup key to set it up via [E5](https://page.twentythreeinreverse.com) in the Indexer module. When setting up a new Indexer, youll be required to specify the nodes backup key.

### Configuring the API

The node can be directly configured and managed via [E5](https://page.twentythreeinreverse.com). All the necessary enpoints and configuration options have been set up on the client side so if you wish to configure storage options for instance, you can do so via [E5](https://page.twentythreeinreverse.com) directly.

### License

E5 Indexer Network is released under the terms of the General Public License (GPL). See the LICENSE file for details.

Copyright © 2024 - Present, Bry Onyoni.
