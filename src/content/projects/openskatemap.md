---
title: OpenSkateMap
year: "2026"
summary: A map of skate spots checked by local skaters
links:
  - label: openskatemap.app
    url: https://openskatemap.app
  - label: App Store
    url: https://apps.apple.com/app/id6822363864
  - label: GitHub
    url: https://github.com/OpenSkateMap
icon: ../../assets/icons/openskatemap.png
order: 3
---

Whenever I went to a new city, I wanted to know where the locals skated. Google mostly showed me skateparks. Street spots were hard to find unless I knew someone there

Some of the apps I tried hadn’t been updated in years. Others cost money or were a pain to use

So I built OpenSkateMap, a free iPhone app. You can find spots with ledges, rails or gaps and share a collection with friends when you’re planning a trip. A local skater checks every spot before it goes on the map

Tap a spot on the map and the app can suggest photos you took there. It finds them on your iPhone, so you don’t have to scroll through your camera roll

I built the app in UIKit with a local first sync engine. The map loads spots straight from your phone while changes sync in the background

Both the [iOS app](https://github.com/OpenSkateMap/ios) and the [backend](https://github.com/OpenSkateMap/cloud) are open source
