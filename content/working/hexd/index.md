---
title: Hexd
date: 2026-11-10T03:21:21+05:30
year: 2026
tags: [development, ai]
featured: true
slug: hexd
description: "Soul searching for films: matching people to the film for the moment they're in"
type: case-study
cover: tempimageq9sm5e.jpg
draft: false
bgColor: "#ffd9a8"
span: full
weight: 5
---
I find that movies, and good art in general, has the potential to leave a lasting impression on how one moves through the world. How they interact with it. 

The right movie, found at the right time in your life, can be an incredibly powerful thing. 

Hexd is an attempt to solve an intersting technical problem:
How can we reccomend a movie based on the right time in someone's life to watch it.



{{< button href="https://hexd-7xr.pages.dev" >}}Try hexd{{< /button >}}

#### The idea
## Every film gets a soul, and people keep rewriting it
Each movie in the system is assigned a soul, which is a vector embedding of how that movie is supposed to make you feel. 

Usual recommenders match on what a film is *about*.  Hexd matches on what a film *does to you*.



#### Capturing the soul

### How do we capture something as abstract as a soul? 

The soul gets captured on a primitive level by an LLM that generates a short summary of the themes it awakens and who it's right for after reading the plot of it. 

That text is turned into a point on a map of meaning, where things that feel alike sit close together. Queries about what you're going through goes on the same map, asked as a feeling rather than a topic, and hexd looks for the nearest films.

Then people take over. Every check-in adds what a film woke in someone and where they were in life, so over time a film's soul is mostly written by the people it reached.

![](tempimageofxssj.jpg "A moment you look for, and films that meet you there")
#### Soul Searching
Instead of looking for a movie through its plot,  you can find a movie by the deeper qualities of it, the feelings it evokes, the moment it was made for.



#### Magic interface
## Designed for meaningful discussions

Points mean alignment, not popularity. The number next to an entry is how much it aligns with you, learned from what you write, vote on and check in. 

The film is the post. Each film has one thread that grows over the years, instead of a list of separate posts.

![](tempimageoef5hm.jpg)



#### Under the hood
## A small intelligence that learns from what is happening

It runs entirely on Cloudflare's free tier. A background engine wakes to read the films, refresh films people are talking about, and pull in new releases.

#### Note on AI

AI in the system, plays the role of a simple intelligence. It does not take a step towards the humans  autonomy, does not pretend to know the answers. It guides you towards teams and passionate artists that have attempted at it.







