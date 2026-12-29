![SHH Rack Toon: a penguin in a hoodie holding a radar, next to a server rack](docs/banner.jpg)

# SHH Rack Toon

Finds kit on your home network and draws it as a neon cartoon rack, with lights that change when something stops answering.

Nobody needs this. It's just a bit of fun, that comes with a houseplant.

<p align="center"><img src="docs/rack.png" width="480" alt="A cartoon rack holding a router, two Raspberry Pis, a server with a VM in it, four USB drives, a WiFi extender and a Bitaxe"></p>

## What it does

- **Finds your kit.** Press one button, and a radar shows each device as it answers.
- **Draws your rack.** There are drawings for routers, switches, servers, Pis, NAS boxes, USB drives, VMs, Bitaxe miners, phones and more. Anything it can't work out becomes a mystery box.
- **Keeps the lights live.** Every device has a light that shows if it's still there.
- **Fills a screen.** Wall view is made for an old tablet or a spare monitor.
- **Saves the picture**, as a PNG or an SVG. IP addresses are left off unless you ask for them.

![The radar part way through a search, with twelve devices found](docs/radar.jpg)

## Run it

You need Docker with Compose, on a Linux machine that's on your LAN. It uses `network_mode: host` to see your network, which doesn't work properly with Docker Desktop on a Mac or Windows PC.

```bash
git clone https://github.com/SelfHostedHomeUK/shh-rack-toon.git
cd shh-rack-toon
docker compose up -d --build
```

Then open `http://your-server:8099` and press **Find my kit**. If that port is taken, change `PORT` in `compose.yaml`.

**To update:**

```bash
git pull
docker compose up -d --build
```

Your rack is kept in the `data` folder, so updating doesn't lose it.

## Using it

- Device types are best guesses. Change any that are wrong and the picture redraws as you go.
- A scan can't see USB drives, so add those by hand.
- It can't see which box a VM runs on, either. If it finds only one server, it puts the VM in there, so check that's right.
- Phones, tablets, laptops and TVs are found but left out of the rack. Tick them if you want them in.
- Phones that are asleep, and some WiFi extenders, may not show up.
- **Look again** adds anything new and leaves your changes alone.
- **Copy polish prompt** gives you wording to have an image AI repaint your saved picture. Check the names in what comes back.

## The lights

It checks each device every 30 seconds.

| Light | What it means |
| --- | --- |
| Green | It's answering |
| Amber | It's missed one to three checks |
| Red | It's missed four or more, which takes about two minutes |
| Grey | It can't be checked, like a USB drive, or it's never answered |

![Wall view, with one device switched off and its light showing red](docs/wall-view.jpg)

It only knows if something is there, not if it's working. For that, use something like [Uptime Kuma](https://github.com/louislam/uptime-kuma).

## Your network

- Nothing leaves your network. There's no account, no tracking and no AI.
- There's no login, so keep it on your LAN and don't put it on the internet.
- Only search a network that's yours.
- The `data` folder holds your device names, IP addresses and hardware addresses. Leave it out if you share your copy.

## See also

- [NetScan](https://github.com/SelfHostedHomeUK/netscanuk-app), where the device finder comes from. It also checks your kit for security problems.
- [Homelab Schematic Prompt Builder](https://github.com/SelfHostedHomeUK/homelab-schematic-prompt-builder), if you want a diagram of how it all connects.

## Licence

[MIT](LICENSE)

*From [Self Hosted Home](https://selfhostedhome.co.uk). Keep it local.*
