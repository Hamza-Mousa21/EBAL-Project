# Free deployment

The project is configured for:

- GitHub Pages for the React/Vite frontend
- Render for the Express API
- TiDB Cloud Serverless for the MySQL-compatible database

## 1. Create the database

Create a free TiDB Cloud Serverless cluster and a database named `ebal`. Copy the cluster host,
port, database user, and password.

TiDB normally uses port `4000`. The server accepts the host, port, user, password, and database
through `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`.

## 2. Deploy the API

In Render, create a Blueprint from this repository. Render will read `render.yaml`. Enter the
TiDB values for `DB_HOST`, `DB_USER`, `DB_PASSWORD`, and set `ADMIN_PASSWORD`. Keep
`DB_SSL=true`.

After deployment, copy the API URL, for example:
`https://ebal-api.onrender.com`.

## 3. Deploy the frontend

1. Open GitHub repository settings.
2. Under **Pages**, set **Source** to **GitHub Actions**.
3. Under **Actions > Variables**, create `VITE_API_URL` with
   `https://YOUR-RENDER-SERVICE.onrender.com/api`.
4. Push to `main` or run the **Deploy frontend to GitHub Pages** workflow.

The frontend URL will be:
`https://hamza-mousa21.github.io/EBAL-Project/`

## Render limitations

Render's free API instance may sleep after inactivity and cold-start on the next visit. The
GitHub Pages frontend and TiDB database remain free, subject to each provider's current limits.
