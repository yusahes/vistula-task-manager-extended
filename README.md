# Vistula Task Manager Extended

- **Student ID:** `79825`
- **Deployed App:** `https://USERNAME.github.io/vistula-task-manager-extended/`

## Database Structure & Relationship
- `categories`: `id` (`BIGINT`, primary key, auto-generated), `name` (`TEXT`, required).
- `tasks`: `id` (`BIGINT`, primary key, auto-generated), `title` (`TEXT`, required), `description` (`TEXT`, optional), `completed` (`BOOLEAN`, default `false`), `category_id` (`BIGINT`, foreign key referencing `categories.id`).
- **Relationship:** One-to-many (`categories` -> `tasks`). Each task belongs to one category via `category_id`, and each category can have many tasks.

## Example REST API Requests
- `GET /rest/v1/categories?select=*` — fetch all categories.
- `POST /rest/v1/categories` — create a category (`{"name": "University"}`).
- `GET /rest/v1/tasks?select=*,categories(name)` — fetch tasks with category names.
- `GET /rest/v1/tasks?category_id=eq.1` — filter tasks by category ID.
- `GET /rest/v1/tasks?completed=eq.false` — filter incomplete tasks.
- `PATCH /rest/v1/tasks?id=eq.1` — update task fields (`title`, `description`, `completed`, `category_id`).

## Pull Requests
- PR in this repository (`statistics.html`): `TODO_ADD_PR_LINK_1`
- PR in partner's repository (`statistics.html`): `TODO_ADD_PR_LINK_2`
