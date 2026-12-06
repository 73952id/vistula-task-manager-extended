# Vistula Task Manager Extended

- Student ID — pending confirmation, also recorded in `info.json`.
- GitHub Pages — pending the GitHub account and Pages deployment.
- Incoming statistics PR and reciprocal statistics PR — add both links after merge.

## Setup

1. Run `database.sql` in the Supabase SQL Editor. The assignment uses separate `extended_` tables. The script seeds University, Work, and Personal.
2. Fill in `supabaseUrl` and `supabasePublishableKey` in `config.json` with the project URL and publishable key. Use sample data because visitors share the demonstration board. Keep secret keys and database credentials out of Git.
3. Enter your student ID in `info.json`. Serve this folder over HTTP locally, then check creating a category, adding a task, changing its category, toggling completion, filtering, deleting, and refreshing.
4. Push to the new public repository `vistula-task-manager-extended`. In GitHub Pages choose **Deploy from a branch**, select `main` and `/ (root)`, and save. Record the deployed URL here after it opens successfully.

## Database

`extended_categories.id` and `extended_tasks.id` are integer identity primary keys. `extended_tasks.category_id` is a required foreign key to `extended_categories.id`. A category can have many tasks. PostgreSQL rejects deletion of a category that tasks still reference. The anonymous API role can read and add categories and perform CRUD on tasks for this shared demo.

## REST API examples

The examples use a POSIX shell and `jq`. Set `SUPABASE_URL` and `SUPABASE_KEY` from your public config. The category lookup and task creation supply IDs from real responses.

```sh
api="$SUPABASE_URL/rest/v1"
lookup=$(curl -fsS "$api/extended_categories?select=id,name&name=eq.University" \
  -H "apikey: $SUPABASE_KEY")
category_id=$(printf '%s' "$lookup" | jq -er '.[0].id') || exit 1

created=$(curl -fsS "$api/extended_tasks" \
  -H "apikey: $SUPABASE_KEY" -H 'Content-Type: application/json' \
  -H 'Prefer: return=representation' \
  -d "$(jq -nc --argjson id "$category_id" '{title:"Review notes",category_id:$id}')")
task_id=$(printf '%s' "$created" | jq -er '.[0].id') || exit 1

curl -fsSG "$api/extended_tasks" -H "apikey: $SUPABASE_KEY" \
  --data-urlencode 'select=id,title,completed,category:extended_categories(name)' \
  --data-urlencode "category_id=eq.$category_id" --data-urlencode 'completed=eq.false'

curl -fsS -X PATCH "$api/extended_tasks?id=eq.$task_id" \
  -H "apikey: $SUPABASE_KEY" -H 'Content-Type: application/json' \
  -H 'Prefer: return=representation' -d '{"completed":true}'

curl -fsS -X DELETE "$api/extended_tasks?id=eq.$task_id" \
  -H "apikey: $SUPABASE_KEY" -H 'Prefer: return=representation'

curl -fsS "$api/extended_categories" \
  -H "apikey: $SUPABASE_KEY" -H 'Content-Type: application/json' \
  -H 'Prefer: return=representation' -d '{"name":"Group project"}'
```

## Statistics contribution

The partner adds `statistics.html` through a pull request. The main page already links to it. The page can reuse `listRows` from `api.js` to read `id,completed,category_id` from the tasks table and `id,name` from the categories table, including categories with zero tasks. Use the partner's student ID on that page.
