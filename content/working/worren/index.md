---
title: Worren
date: 2026-11-11T09:23:21+05:30
year: 2026
tags: []
featured: true
slug: worren
description: Creating a privacy-first mobile app for making software for yourself
type: case-study
cover: ""
coverScene: cover.js
draft: false
externalurl: https://worren.world
bgColor: "#faae00"
weight: 1
span: full
taggrid:
  - title: "Role"
    value: "Design and development"
  - title: "Year"
    value: "2026"

  - title: "Year"
    value: "2026"
---
Software development stack for non-developers.

Worren lets you make small apps for your own life, like a reading log, a meal tracker or a health diary. You describe what you want in a sentence, check what it will keep, and it builds the app. The entries stay on your phone.

{{< button href="https://worren.world" >}}Website{{< /button >}}

#### The process

### Designing the experience and the system as one thing

A usual process would take me from research to wireframes to screens, and then hand the technical questions to engineering. For Worren, I wanted to work through the entire chain, and take it from concept to design, and then to a usable and functional experience.

I ideated on the experience and the technology together. Every experience idea raised a technical question, and every technical option was grounded in usabiliy.

{{< figure src="experience-and-system-map.png" caption="One map for both: what the person does (yellow) and what the system does in response (green), laid over a double diamond" >}}

#### Understanding intent

### Can a sentence really describe an app?

Before thinking about how to generate anything, I questioned the input. People don't think in databases and screens. They think "I want to keep track of the books I read".

I wrote a ten part checklist to test whether a prompt says enough to build from: intent, capture, value, organisation, retrieval, actions, intelligence, time, boundaries and the opening experience. It is a research tool and a technical spec at the same time. Whatever the prompt leaves out is what Worren probes deeper for.

#### Architecture

### Using design thinking to shape the technical system

I broke "an app" into the concepts it is made of (database, schema, interface, state, backend functions, auth, integrations, hosting) and separated them from the concepts needed to develop one (version control, testing, deployment). This showed me what a person should be deciding, and what Worren should quietly take care of.

{{< figure src="app-concepts.png" caption="Taking an app apart to decide what the person sees and what stays hidden" >}}

#### The key decision

### The screens can be flexible. The data cannot.

My first idea was a free-form registry that apps would write into. It was simple to imagine, but it would not let people build software that was really theirs.

I moved to a **field builder**. Each field has a type, such as text, number, date, rating or location, and each type comes with a default way of being shown. This one decision does a lot of work:

- **For the person**, it turns the technical step of designing a schema into a quick check of "is this what you want to keep?"
- **For generation**, the AI has clear building blocks to design screens around.
- **For later**, records from different apps can be searched, exported and viewed in one place.

AI does the translation and the person confirms it. "The book I'm reading" becomes a text field. "How much I read" becomes a number of pages. A start and end time becomes a date and a duration. Nobody has to learn what a data type is.

#### Creation flow

### Every step is both a screen and a contract

I designed each step of making an app as two things at once: what the person sees, and what the system takes in and gives back.

| The person | The system |
| --- | --- |
| Writes a sentence, or picks a template | Works out what is missing and writes questions with options to pick from |
| Answers, one question at a time | Turns the answers into a set of fields |
| Checks and edits the fields | Generates the app, plus rules for how each field is shown |
| Opens their app | Saves and reads entries on the phone |


#### Reflection

This project gave me immense confidence in my abilities as a designer. I was able to take an ambitious and novel idea, and turn it into a tangible experience. As a designer, you either tone down the speculative and imaginative aspect of your work, or let go of constraints of practicality. Through this project I wanted to keep that spirit alive, while also making sure that the idea was not just left in my head but delivered to people to use.

The process of developent, Apple review, and recieving real user feedback taught me more than any other project, and introduced me to a new world of constraints to get around while building ideas.
