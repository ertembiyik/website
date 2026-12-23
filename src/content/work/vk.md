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

## Mini Apps

Mini Apps run in a web view inside VK. I worked on the catalog, discovery, ads and the WebKit bridge that let Mini Apps call native iOS APIs

## Steps and workouts

One of my first tasks at VK was simplifying GPS tracks from workouts. I used the [Ramer–Douglas–Peucker algorithm](https://en.wikipedia.org/wiki/Ramer%E2%80%93Douglas%E2%80%93Peucker_algorithm) to keep the turns and skip redundant points along straight stretches. On one test route that cut the number of points by 98%, from 659 to 12

For VK Steps, I built a [Live Activity](https://rozetked.me/news/28079-prilozhenie-vkontakte-poluchilo-vidzhet-live-activity-dlya-ios-16) for the Lock Screen and Dynamic Island. You could see your step count, progress toward your daily goal and where you ranked among friends

I also worked on [watchOS widgets](https://www.iphones.ru/iNotes/vkontakte-krupno-obnovila-prilozheniya-s-novymi-funkciyami-ios-16-razbiraemsya-chto-izmenilos-12-14-2022) so you could check your steps right on your watch face

## Navigation

I led the work on [customizing the tab bar](https://m.vk.com/wall-35005_54964). Normally, once you add a sixth tab, UIKit puts the extra tabs under More. We made it possible to keep them all visible. I also reverse-engineered UIKit to keep the classic tab bar on iPadOS 18

On the Services screen, you could customize the widgets and drag them around like on the iPhone Home Screen. I rebuilt that screen with custom collection view layouts, animations and live updates

## Infrastructure

On the iOS infrastructure team, I was responsible for VKUI, our design system, as well as app architecture and code reviews across teams

We moved the app to [Tuist](https://github.com/tuist/tuist), split it into 300+ modules and deleted 86,000 lines of legacy code

## Performance

I spent a lot of time profiling the app. Fixing the bottlenecks I found during startup cut p90 launch time by 8%

Image filters were another bottleneck. In [my Core Image talk](https://www.youtube.com/watch?v=WytO_dmqr7s), I showed how we went from running filters on the CPU with Accelerate to applying them all in one pass on the GPU

## AI tools and testing

I led the work on automated code review with models we hosted ourselves using [vLLM](https://github.com/vllm-project/vllm)

The QA teams at VK and Dzen used Claude Code skills I wrote to generate UI tests. At VK, that work started our shift from manual QA toward fully autonomous testing on iOS and Android

I also helped teach our QA engineers iOS development and how to write tests with AI. Over time, we were able to maintain the same level of quality on both platforms with a smaller QA team
