# **App Name**: StudyMate AI

## Core Features:

- User Authentication: Secure email/password login and signup with session management and user-based data isolation.
- Subject Tracking: Create subjects, add topics, mark completion, track subject-wise and overall progress percentages. Completion dates are stored, and progress updates in real time.
- To-Do List: Manage tasks with deadlines (date and time), completion status, and overdue detection. Tasks can be created, edited, deleted, and sorted by deadline.
- Progress Visualization: Display subject-wise and overall completion using responsive charts. Handles empty states, zero values, and undefined data safely.
- AI Study Schedule Generator: Generates an optimized study plan using an LLM tool based on exam date, remaining topics, subject difficulty, and daily available study hours. Distributes workload and allows regeneration. The schedule is stored in Firestore.
- Data Persistence: Data is stored and managed on Firestore with proper document structuring under each user.

## Style Guidelines:

- Primary color: Deep indigo (#3F51B5) for focus and intelligence.
- Background color: Very light indigo (#E8EAF6) to avoid distraction.
- Accent color: Complementary amber (#FFC107) for highlighting important elements.
- Body and headline font: 'Inter' sans-serif for a modern, objective, and neutral look.
- Use simple, clear icons from a consistent set (e.g., Material Design Icons).
- Clean, responsive layout with a dashboard-style presentation for key information.
- Subtle transitions and animations for loading states and real-time updates.