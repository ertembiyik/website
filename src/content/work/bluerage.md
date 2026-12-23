---
title: Bluerage Software
role: Founder
period: Mar 2025 – Feb 2026
summary: Build mini apps on your phone by describing what you want
links:
  - label: bluerage.software
    url: https://bluerage.software
  - label: GitHub
    url: https://github.com/blueragesoftware
  - label: X
    url: https://x.com/blueragehq
icon: ../../assets/icons/bluerage.svg
order: 2
---

We started with an iOS app. You’d type in what you wanted to build and get a mini app you could share. We worked closely with [Z Fellows](https://zfellows.com) on the idea

## Mini apps

Each mini app ran in a web view. To make it feel native, we wrote custom WebKit script handlers that let JavaScript call iOS APIs. With your permission, a mini app could show you what was on your calendar that day

We later moved to [Telegram Mini Apps](https://core.telegram.org/bots/webapps) so you could build one just by chatting with our bot

## Cloud agents

Next I built an [open source iOS app](https://github.com/blueragesoftware/iOS) for cloud agents. I wanted to give an agent a task once and tell it how often to repeat it

You’d describe the task, connect your tools and tap Run. The agent kept working even after you closed the app. You could come back later and see the results of every run

Along the way I [contributed a fix](https://github.com/openai/openai-agents-js/pull/499) to [OpenAI’s Agents SDK](https://github.com/openai/openai-agents-js)
