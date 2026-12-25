import type { ReactNode } from 'react'
import type { SceneKind } from '@ledgr/ui'
import { IndianRupee, HeartPulse, Briefcase, CheckSquare } from '@ct/shared/icons'

/* Every claim on the landing page must be true in the product today. Check the code before adding one. */

export const PAINS = [
  { title: '“Where did this month’s money go?”', answer: 'Every spend lands in a category with a budget. When you save one, PAOS tells you what it did to that budget.' },
  { title: '“Who still owes me?”', answer: 'Lending and borrowing sit beside your accounts as “You gave” and “You got”, so the balance with each person is never a guess.' },
  { title: '“What was I supposed to do about that goal?”', answer: 'A goal breaks into milestones, projects and tasks. Progress moves only when the work does.' },
]

export interface AreaData { icon: ReactNode; name: string; scene: SceneKind; promise: string; feats: string[] }

export const AREAS: AreaData[] = [
  { icon: <IndianRupee size={22} />, name: 'Finance', scene: 'finance', promise: 'Know what you can still spend.', feats: ['Accounts, income and expenses in ₹ with lakh grouping', 'Category budgets, bills and EMIs, savings goals', 'Money lent and borrowed, person by person'] },
  { icon: <HeartPulse size={22} />, name: 'Health & Body', scene: 'health', promise: 'See the habit before it breaks.', feats: ['Habits with streaks', 'Workout plans and history', 'Meals against calorie and macro targets, weight trend'] },
  { icon: <Briefcase size={22} />, name: 'Career & Learnings', scene: 'career', promise: 'Walk into your review with numbers.', feats: ['Roles and pay history', 'How your pay has grown', 'Learning in progress and a resume kept current'] },
  { icon: <CheckSquare size={22} />, name: 'Workspace', scene: 'planner', promise: 'Turn “someday” into this week.', feats: ['Goals, milestones, projects and tasks, linked', 'Due dates, priorities and repeating tasks', 'Today and overdue in one list'] },
]

export const REASONS = [
  { title: 'One picture, not four apps', desc: 'Spending, habits, pay and tasks usually live in separate places. Side by side, you notice what one app alone never shows.' },
  { title: 'Only what you want', desc: 'Turn areas on or off. Use it just for money today and add the rest later.' },
  { title: 'Made for a keyboard', desc: 'On the web: ⌘K to find anything, ⌘N to add, sortable tables and detail panes.' },
  { title: 'Made for India', desc: 'Rupees, lakhs and EMIs are the starting point, not an afterthought.' },
]

export const STEPS = [
  { title: 'Create your account', desc: 'All it takes is an email and a password.' },
  { title: 'Pick your areas', desc: 'Choose what you want to keep an eye on. Change it any time.' },
  { title: 'Add one real thing', desc: 'Yesterday’s lunch, a habit, a task. The picture builds from there.' },
]

export const FAQ = [
  { q: 'Is there a phone app?', a: 'There is an Android app that works offline and keeps its data encrypted on the phone. It is not on Google Play yet. The website works in a phone browser too.' },
  { q: 'Where is my data?', a: 'What you enter on the website is stored in our database (Supabase, Mumbai), readable only by your signed-in account under its access rules. It is not end-to-end encrypted. The Android app keeps data on the phone unless you turn sync on.' },
  { q: 'Do the phone and the website share data?', a: 'Only if you turn sync on in the Android app. It is off by default.' },
  { q: 'Can PAOS read my bank account or SMS?', a: 'No. You add entries yourself. PAOS never asks for bank logins.' },
  { q: 'Can I delete my data?', a: 'You can delete entries in the app. To remove your whole account, email us and we will do it.' },
  { q: 'Who is it not for?', a: 'Businesses, teams, or anyone who wants transactions pulled from the bank automatically. PAOS is for one person keeping their own life in order.' },
]
