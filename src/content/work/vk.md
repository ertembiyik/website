---
title: VK
role: Senior iOS engineer
period: Aug 2022 – Nov 2025
summary: Superapp for 100M+ people. Mini Apps platform, navigation, infra, performance, AI tooling
links:
  - label: vk.com
    url: https://vk.com
icon: ../../assets/icons/vk.png
order: 3
---

I spent three years on the iOS team at VK, a superapp used by over 100 million people. I ended up #3 out of 425 iOS contributors

## Super App

We redesigned the Services tab a few times. In the first version I worked on, we wrote the UI in TypeScript. M42, our own take on React Native, rendered it with native iOS controls

I helped rewrite the screen in UIKit with a new architecture. We added optimized gradient blurs, adaptive text colors and live updates over SSE. For the third redesign, I built the widget settings. You could customize your widgets and drag them around like on the iPhone’s SpringBoard

I also built the custom collection view layout and the animation you saw when you pulled down to refresh

## Mini Apps

Mini Apps run in a web view inside VK. I worked on the catalog, discovery, ads and the WebKit bridge that let Mini Apps call native iOS APIs. One of the methods I added let a Mini App update a Live Activity on your Lock Screen

## Steps and workouts

One of my first tasks at VK was simplifying GPS tracks from workouts. I used the [Ramer–Douglas–Peucker algorithm](https://en.wikipedia.org/wiki/Ramer%E2%80%93Douglas%E2%80%93Peucker_algorithm) to keep the turns and skip redundant points along straight stretches. That cut the number of GPS points by 96%

For VK Steps, I built a [Live Activity](https://rozetked.me/news/28079-prilozhenie-vkontakte-poluchilo-vidzhet-live-activity-dlya-ios-16) for the Lock Screen and Dynamic Island. You could see your step count, progress toward your daily goal and where you ranked among friends

I also worked on [watchOS widgets](https://www.iphones.ru/iNotes/vkontakte-krupno-obnovila-prilozheniya-s-novymi-funkciyami-ios-16-razbiraemsya-chto-izmenilos-12-14-2022) so you could check your steps right on your watch face

## Navigation

I led the work on [customizing the tab bar](https://m.vk.com/wall-35005_54964). Normally, once you add a sixth tab, UIKit puts the extra tabs under More. We made it possible to keep them all visible. I also reverse-engineered UIKit to keep the classic tab bar on iPadOS 18

## Infrastructure

On the iOS infrastructure team, I was responsible for VKUI, our design system, as well as app architecture and code reviews across teams

We moved the app to [Tuist](https://github.com/tuist/tuist), split it into 300+ modules and deleted 86,000 lines of legacy code

## Performance

While profiling the app, we noticed that launch time varied with how often people opened VK. We cut p75 launch time by 10%

Image filters were another bottleneck. In [my Core Image talk](https://www.youtube.com/watch?v=WytO_dmqr7s), I showed how we went from running filters on the CPU with Accelerate to applying them all in one pass on the GPU

## AI tools and testing

I took over our code review bot and helped roll it out to eight repositories. We ran Qwen on our own servers

The QA teams at VK and Dzen used Claude Code skills I wrote to generate UI tests. We also built custom commands for OpenCode and recorded a walkthrough for QA

I helped teach our QA engineers iOS development and how to write tests with AI. As we automated more of the testing, a smaller QA team could maintain the same level of quality on iOS and Android
