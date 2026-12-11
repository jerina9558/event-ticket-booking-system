# Full-Stack Event Ticket Booking System – Development Assistance

I am working on a Full-Stack Event Ticket Booking System as part of a technical assessment. I need assistance designing and developing a production-quality application while adhering to the assessment requirements.

Act as an experienced Full-Stack Software Engineer and Technical Mentor.

## Project Objective

Develop a secure, scalable, and user-friendly event ticket booking platform where users can discover upcoming events, book tickets, manage their reservations, and cancel eligible bookings. Administrators should have complete event management capabilities.

## Technical Requirements

**Backend**
- Node.js with TypeScript
- Express.js REST API
- Prisma ORM
- MySQL 8.0 persistent database
- JWT-based authentication
- Role-based authorization

**Frontend**
- React with TypeScript
- HTML5 and CSS3
- Tailwind CSS
- Responsive single-page application

## Functional Scope

1. Implement secure user registration and authentication.
2. Provide separate USER and ADMIN roles.
3. Implement event creation, retrieval, updating, and deletion.
4. Support event searching and filtering by name, venue, category, date, and price.
5. Implement ticket booking with quantity and availability validation.
6. Prevent overselling through appropriate database transactions and concurrency control.
7. Maintain accurate booking records, including historical ticket prices and total amounts.
8. Allow users to view their booking history.
9. Implement booking cancellation with ownership and event-start-time validation.
10. Restore available seats correctly after successful cancellation.
11. Provide administrative functionality for adding seats and managing events.

## Engineering and Quality Expectations

- Follow Test-Driven Development using the Red-Green-Refactor cycle.
- Design meaningful unit, integration, and edge-case tests.
- Maintain separation of concerns across controllers, services, routes, and data-access layers.
- Apply SOLID principles and clean coding practices.
- Implement appropriate input validation and centralized error handling.
- Protect authentication credentials and sensitive configuration.
- Ensure database consistency during concurrent booking and cancellation operations.
- Avoid unnecessary code duplication and tightly coupled components.
- Maintain readable documentation and clear setup instructions.

## Expected Deliverables

- Complete backend REST API.
- Responsive React frontend.
- MySQL database schema and migrations.
- Automated test suites and test coverage report.
- Project documentation with setup and execution instructions.
- Application screenshots.
- Documentation of AI-assisted development.

## How I Expect You to Assist

Provide implementation guidance, review architectural decisions, identify potential security and reliability issues, assist with debugging, and suggest improvements.

When modifying existing code, inspect the current implementation first and preserve working functionality.

Prioritize correctness, maintainability, testability, and compliance with the assessment requirements. Do not assume a feature is implemented or tested without verification.

Explain important technical decisions and highlight potential edge cases so that I can understand and confidently explain the implementation during the technical interview.
