# Rails by Clear Web

Generate a standalone Next.js booking backend with TypeScript and Clean Architecture. The example supports one worker and 30-minute appointments. It stores bookings in memory for local development.

## Create a project

Use Node.js 24 and npm. Run these commands from the directory where you want the new app.

```sh
git clone https://github.com/Clear-Web-IL/rails.git
node rails/create.mjs studio
cd studio
npm ci
npm run check
npm start
```

Choose a new name starting with a lowercase letter and containing only lowercase letters, digits and hyphens. Generation refuses existing paths. The app runs independently of the checkout.

Follow the [booking example](template/README.md) to create your first appointment. Restarting the server clears the schedule.

## Development

[Architecture](ARCHITECTURE.md) · [Product specification](PRODUCT_SPEC.md) · [Roadmap](ROADMAP.md) · [Contributing](CONTRIBUTING.md)

Licensed under [Apache 2.0](LICENSE).
