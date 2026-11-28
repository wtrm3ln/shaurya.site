---
title: CES
date: 2026-11-21T22:10:53+05:30
year: 2025
tags: []
featured: true
slug: ces
description: A training platform for high stakes emergency situations
type: case-study
cover: cover.jpg
bgColor: "#B9D3FD"
taggrid:
  - title: "My role"
    value: "Research & Development"
  - title: "Focus"
    value: "The AI enabled CES game"
  - title: "Part of"
    value: "Emergency training platform for refineries"
  - title: "Year"
    value: "2026"
draft: false
weight: 3
---

CES was a small part of a much larger project: an emergency training platform for refineries. The platform was built around four ideas: **AI generated role based tests, realistic emergency scenarios, refinery and unit specific training, and AI feedback with skill gap identification.**

I worked on research and development across the platform, and specifically on the AI enabled CES game, the part where trainees stop answering questions about an emergency and start living through one.

{{< button href="https://ces.m3ln.workers.dev" >}}Try the CES game{{< /button >}}


#### The equation

### Petrochemicals + Extreme Temperatures + Complex Processes + Generic Training

{{< figure src="equation.jpg" caption="The equation" >}}

Crude oil is processed at **340°C to 400°C**, under high pressure to keep the oil in liquid form and stop vaporisation. A tiny fracture can release a massive volume of vaporised crude oil in the region.

{{< 2col >}}
  {{< col >}}
![A tiny fracture in a refinery line](images/fracture.jpg)
  {{< /col >}}
  {{< col >}}
![The vapour cloud ignites](images/explosion.jpg)
  {{< /col >}}
{{< /2col >}}


#### BP Texas City Refinery Explosion (2005)

### Why?

{{< figure src="texas-city.jpg" caption="BP Texas City Refinery Explosion (2005)" >}}

1. Operators did not follow procedure while filling crude oil.
2. Alarms were ignored or not properly acted upon.
3. Workers received conflicting procedure instructions.

None of these are equipment failures. They are failures of people knowing what to do, and doing it together, under pressure.


#### What is the problem?

{{< 3col >}}
  {{< col >}}
**The stakes could not be higher.**

Accidents in refineries are not just business risks; they are catastrophic threats to worker safety and the environment.
  {{< /col >}}
  {{< col >}}
**Incredibly complex systems.**

A single misunderstanding or misstep can turn into a major incident. It's not enough to have a general idea of safety protocols; every worker must have a deep understanding of proper procedures for their unit and role.
  {{< /col >}}
  {{< col >}}
**Flammable petrochemicals.**

Refineries deal with dangerous and highly flammable substances at extreme temperatures. Without proper protocol, these materials can easily ignite, explode, or release toxic fumes.
  {{< /col >}}
{{< /3col >}}


#### What does the data say?

### 72% of refinery incidents in the past 5 years could have been avoided by proper training.

{{< metrics >}}
  {{< metric value="46%" label="Incidents caused by SOP violations" >}}
  {{< metric value="12%" label="Incidents caused by inadequate worker knowledge" >}}
  {{< metric value="9%" label="Incidents caused by PPE violations" >}}
  {{< metric value="5%" label="Incidents caused by violation of the work permit system" >}}
{{< /metrics >}}

<small>*OSID, Ministry of Petroleum and Natural Gas</small>


#### Why does training fail?

### A new batch, one safety briefing, and a group chat

A new training batch gets one standard safety briefing, and the questions surface later, in the group chat.

**Training is generic, but every unit is different.** Arun, a trainee, works on the distillation unit, where fire suppression works nothing like what the safety officer showed. *"Each area has specific protocols. We really need role-specific training sessions…"* But *"we can't manage multiple sessions together, the training team does not have that bandwidth."*

**New joiners stay quiet.** After the hazmat training: *15 minutes of silence*. Then, one by one: *"I didn't understand the containment steps at all. But everyone else seemed to get it."* *"I had questions too but didn't want to slow everyone down."* The supervisor's reply says it all: *"This happens every single training session. New joiners stay quiet, then make mistakes on-site."*


#### ~~Why do we need AI?~~

### Are we using AI for the sake of it?

**No.**

{{< 3col >}}
  {{< col >}}
**Complex role structures**

AI can help deliver personalized training based on worker roles or unit assignments.
  {{< /col >}}
  {{< col >}}
**Scenario generation**

Context keeps evolving at refineries. New regulations, new machinery, new processes and new management. AI generated scenarios for the current context train workers better for anything they may face at work.
  {{< /col >}}
  {{< col >}}
**Personalized feedback**

AI can give sharp and accurate feedback, at scale, for the entire workforce. Identifying gaps becomes easier for management as well as individuals.
  {{< /col >}}
{{< /3col >}}


#### The gap tests can't close

### Knowing the procedure is not the same as following it at 2:40 am

Tests tell us what a worker *knows*. Texas City wasn't a knowledge problem. The procedure existed. The alarm went off. People had instructions, just not the same ones. What failed was acting on it, together, with the clock running.

A multiple choice question can't rehearse that. You can't practise a loss of containment on a live unit either. So once trainees finish their AI generated tests, the platform unlocks one more thing: **the CES game**.

This is the part I took from research into a working prototype.


#### The CES game

### Rehearse the worst day, together.

CES runs multi-role emergency exercises in the browser. Each person takes a role, sees the incident from their own post, and makes decisions that change a shared plant state and branch what happens next. At the end, the team gets a debrief with the outcome, every decision made, and why it mattered.

The prototype is built around the same failures we saw in the research.


#### 01 · Role and unit specific

### Same alarm. Two different incidents.

{{< video src="ces-two-roles.mp4" poster="ces-two-roles.jpg" autoplay="true" loop="true" caption="Two trainees, two roles, one live session" >}}

Rajesh joins as the control room operator and Arun as the field operator, using a 6 character code. The alarm is the same, but Rajesh sees console readings while Arun hears a hiss and reads 84 bar on his gauge.

This is the conflicting instructions problem, turned into practice. Nobody has the full picture, so the only way through is to build one together: verify, report, then act. When they do, the plant stabilises.


#### 02 · Realistic emergency scenarios

### What happens when the alarm is ignored

{{< video src="ces-escalation.mp4" poster="ces-escalation.jpg" autoplay="true" loop="true" caption="Silencing the alarm, and what follows" >}}

The control room silences the alarm as a sensor fault, and the field operator waits. Pressure passes 105 bar, a flange lets go, and the scenario escalates to loss of containment. Attacking a pressurised hydrocarbon fire with a portable extinguisher ends in a major incident.

*"Silence the alarm; it is probably a sensor fault"* is the Texas City failure written as an option. Here, picking it costs nothing but a debrief.

Every step carries a hazard and a severity. The pressure goes into the play itself: a severity banner, a decision timer, live gauges, and a 3D model of the unit that moves from alarm to gas release, fire and explosion. Training has to feel a little like the real thing for the reflexes to carry over.


#### 03 · AI feedback and skill gap identification

### The debrief says what the room didn't

{{< video src="ces-debrief.mp4" poster="ces-debrief.jpg" autoplay="true" loop="true" caption="Outcome, what good looked like, and every decision" >}}

The research showed new joiners stay quiet. The debrief doesn't wait to be asked. Each role is shown its ideal response next to what was actually done, and every decision comes with the reason it mattered: *"Assuming a fault without checking is a classic precursor to escalation."* The gaps are visible to the trainee, and to the people training them.


#### 04 · AI generated scenarios

### New regulations, new machinery, new scenario

{{< video src="ces-generate.mp4" poster="ces-generate.jpg" autoplay="true" loop="true" caption="Generating a refinery specific scenario from roles and ideal behaviour" >}}

Context keeps evolving at refineries, so scenarios can't be a fixed library. Here, a trainer describes a furnace tube rupture in the crude distillation unit, picks the refinery environment, and defines the roles in the room, writing down what each role should *ideally* do. The AI writes a complete scenario built around those roles and adds it to the library. The ideal is the part that matters most: the ideal behaviour becomes what the exercise tests and what the debrief measures against. Here, "follow the furnace emergency SOP" and "keep the team on one radio channel" turn into things the team has to track while the fire spreads.

{{< accordion title="Under the hood" >}}
Everything runs on Cloudflare. A single Worker serves the app and the API, a Durable Object per session holds live state over WebSockets so every role stays in sync, D1 stores generated scenarios, and Workers AI writes new ones.

A generated scenario is never trusted as is. It goes through structural and semantic validation and a repair loop, and every possible choice path is walked to make sure each one reaches an ending. A scenario that can trap a team in a loop is worse than no scenario.
{{< /accordion >}}

{{< button href="https://ces.m3ln.workers.dev" >}}Try the CES game{{< /button >}}


#### Process

### How I got here

{{< process "Understanding the brief" "Secondary research" "Understanding users" "Defining the problem" "Developing the solution" "Designing the platform" >}}

{{< accordion title="What went into each step" >}}
1. **Understanding the brief:** assumptions, ideas and questions.
2. **Secondary research:** oil and gas overview, emergency scenarios, current training methods, regulations, future trends.
3. **Understanding users:** expert interviews, online forums.
4. **Defining the problem:** MoSCoW, affinity mapping, HMW's, insight generation.
5. **Developing the solution:** brainstorming, Eisenhower matrix, task flows, user flows, information architecture.
6. **Designing the platform:** design system, visual design, UI design.
{{< /accordion >}}
