---
title: Pool
role: Founding engineer
period: Feb 2026 – now
summary: AI app with 75M+ saved screenshots. I lead engineering
links:
  - label: pool.day
    url: https://pool.day
  - label: App Store
    url: https://apps.apple.com/app/id6752956163
  - label: PoolKit
    url: https://github.com/ram-company/pool-kit
  - label: Pool CLI
    url: https://github.com/ram-company/pool-cli
  - label: TechCrunch
    url: https://techcrunch.com/2026/06/11/pools-new-app-turns-your-screenshots-into-a-searchable-memory-bank/
icon: ../../assets/icons/pool.png
order: 1
---

I lead engineering for Pool at Random Access Memories

Say you took a screenshot of a jacket a few months ago. All you remember is that it was green. Search for “green jacket” in Pool and you’ll see how much it costs and where to buy it

[General Catalyst](https://www.generalcatalyst.com/) backed us, and [The Verge](https://www.theverge.com/tech/949465/pool-screenshots-app-disclosure-day-installer) and [TechCrunch](https://techcrunch.com/2026/06/11/pools-new-app-turns-your-screenshots-into-a-searchable-memory-bank/) covered the launch. We got to 75 million saved screenshots without spending a dollar on marketing

## Mini apps

The places you screenshot show up on an interactive map. For music, we built a little iPod-style player. You can run your thumb around the click wheel to flip through the album covers

We laid out the articles you save like a newspaper. There’s also a bookshelf, a calendar and a cookbook. If a recipe says to bake something for 20 minutes, you can start the timer right there

## iOS / Infrastructure

I moved the main screens from SwiftUI to UIKit and rearchitected the app so we can build and test each feature independently. The modules talk to each other through shared interfaces

Tap a screenshot and you can swipe it back into place before it’s even finished opening. I built those zoom transitions and our famous water glass effect

Scrolling fast used to leave you staring at a bunch of gray boxes. I rewrote the home feed to fix that. You can also drag screenshots straight into the Dynamic Island to delete them

Pool keeps a copy of your data on your phone so you can search offline. The sync engine I built resolves conflicts when you reconnect

I built the first version of our backend, set up push notifications and production alerts, and handle App Store releases

## PoolKit and Pool CLI

[PoolKit](https://github.com/ram-company/pool-kit) lets other apps use the same search engine I built for Pool. It searches 50,000 photos in 0.11 seconds on an iPhone 17 Pro Max

I made [Pool CLI](https://github.com/ram-company/pool-cli) so you or your coding agent can work with your Mac’s photo library from the terminal

You can ask it to find photos of you in Tokyo, skip near-duplicates and show you the rest on a contact sheet. Pick the ones you like and have it make an album in Photos or export them as JPEGs
