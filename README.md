# Day two review

Prototype: https://lukaszpyrzynski.github.io/toggl-review/

Process board in Figma (research, problem, flow sketch): https://www.figma.com/design/YOpXiWuIbBLAlrBqqdxOUL/Toggle-test-task

## What this is

A freelancer opens yesterday on their laptop and finds a timer that ran all night, two logs that overlap and two planned hours with nothing logged. The prototype lets them fix all three in about a minute. It ends with one billable total that the phone shows too. Everything runs in the browser on fake data.

## How to try it

Press Review yesterday on the orange banner, or the orange stop button, and answer three questions. Each answer redraws the day and the billable total straight away, and every change can be undone. Start over in the top right brings the morning back. The phone on the right reads the same record about a second later, and you can stop the overnight timer from there as well.

## The problem

I rebuilt the brief's day in a fresh Toggl account and looked at it on the web and in the iOS app. The record was wrong in three ways and Toggl presented it as right. The forgotten timer was visible all night in the phone’s Dynamic Island and on the lock screen. The only warning was an email after about eight hours, sent in the middle of the night, and the next morning’s summary email reported the inflated total as if it were real. Stopping it earned a “Nice start, 18h 36 min logged” and an offer to plan the same block again for tomorrow. The overlap showed up only in a hover tooltip and was still counted twice. The two missing hours next to the plan weren’t flagged anywhere. And different views gave different totals, so there was no single number to trust or put on an invoice.

Editing entries isn’t the hard part. Knowing which number to trust is. So the design points out each problem, suggests a fix where the plan gives a good reason for one, and never changes billable time without the freelancer confirming it.

## The assumption it rests on

The freelancer remembers yesterday well enough to confirm or correct a suggestion, and their plan is a good first guess. If that turns out to be wrong, suggestions from the plan won’t be enough, and the design would have to reconstruct the day from evidence such as calendar events or phone activity instead.

## Decisions I made along the way

In the prototype it’s Monday 21 December at 09:12, and the clock keeps running. Time counts on the day it actually passed, so an overnight timer splits between yesterday and today, and every view uses that one rule. That’s how the web calendar, the review, the phone list and the phone totals always agree.

Problems are listed by how much money they move, biggest first. The timer suggests 17:00 because that’s when the planned block ended, and it says so. The plan is only a starting point, because the timer started on the way to a call and calls run over, so later times sit one click away. Without a plan there is no suggestion at all, only the question of when it ended. The gap suggests logging it as planned, with “I wasn’t working” just as quick. The overlap has no suggestion, because the plan says nothing about which of the two logs is right.

The fix happens on the web, as the brief asks. The phone shows the same record, a short banner about the overnight timer and a way to stop it. Stopping it there asks when it actually stopped rather than stopping it silently. Sync is simulated with a delay of about a second.

Text and controls meet WCAG 2.1 AA, checked with axe-core across ten states of the flow, and every problem in the calendar can be reached with the keyboard. On a narrow screen, such as a phone, the prototype shows one device at a time with a switch between them. It’s meant for a laptop. The app is called Tracker and doesn’t use Toggl’s branding, since the brief says it doesn’t need to look like Toggl. The components come from Mantine.

## What I left out

Prevention is only sketched. At the end of the review the freelancer can turn on a reminder on the phone for when a timer runs an hour past the plan, and the phone shows a preview of it, but the reminder itself isn’t built. There is no auto-stop and no warning when an overlapping entry is created. I didn’t use calendar or device activity as evidence for the gap. Reviewing more than one day, invoicing, teams and approvals are out. I also considered a full review flow on the phone and skipped it, because the brief puts the fix on the web and the phone mainly needs to agree with it.

## Working with AI

I worked with Claude from the first minute. It drove Toggl in my browser to rebuild the scenario, drafted the research notes, sketched the flow in Figma and wrote the code. I set the direction, reviewed every step and clicked through everything myself.

Plenty of what it produced didn’t survive. Its first research notes included things like the billable rate defaulting to today and calendar snapping to 15 minutes. They were true but had nothing to do with the brief, so I cut them and kept the four findings that match the scenario. Its first written drafts were full of labels, bullet points and colons that read as generated, so I had everything rewritten as plain prose. It planned to build on shadcn/ui, couldn’t reach the registry and moved to Mantine. I kept that, because the brief only asks for a library I didn’t make.

The most useful moments were the mistakes. In the first build, pressing stop on the phone ended the overnight timer at 17:00 without asking, and sixteen hours disappeared with no explanation. That broke the one rule the whole design rests on, and I only found it by clicking through. An audit I asked for afterwards showed that the prototype repeated Toggl’s own inconsistency, with today showing a block of time next to a total of zero. It also showed that the overlap had a “suggested” answer with no reason behind it. All of these are fixed. I also turned down an “accept all suggestions” button. It would be faster, but it would change billable time without the freelancer confirming each change.

I trust the result because every total comes from one function, and I checked the numbers on the web, in the review and on the phone at each step of the flow, after undo and after stopping the timer from the phone.

## What I’d check next

The memory assumption, first. I’d ask five or six freelancers who bill by the hour to rebuild their last messy day from their own plan. If they can’t say with confidence when they stopped or what happened in the gap, the design should move from confirming suggestions to reconstructing the day from evidence.

## Running it locally

```
npm install
npm run dev
```
