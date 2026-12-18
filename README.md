# Web Flash Cards

A modern flashcard application for language learning with AI-powered card generation.

## Membership Tiers

### Standard (Free)
The Standard tier is free for lifetime use and includes the following limits:

| Feature | Limit |
|---------|-------|
| Word Selection from Text | Maximum 30 words per set |
| Manual Card Creation | Unlimited |
| AI Generation | 3 credits total (1 credit per generation) |
| AI Prompt Length | Maximum 20 words |
| AI Usage | Limited to one generation per set |

### Premium (€5/month)
The Premium tier offers significantly increased limits for power users:

| Feature | Limit |
|---------|-------|
| Word Selection from Text | Maximum 100 words per set |
| Manual Card Creation | Unlimited |
| AI Generation | 15 credits per month |
| AI Prompt Length | Maximum 50 words |
| AI Usage | Multiple generations per set |
| Priority Support | Yes |

### Additional AI Credits
Users can purchase additional AI generation credits if needed:
- €1 = 1 additional AI credit
- Credits can be purchased at any time
- Credits never expire

## Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Local browser testing

`npm run test:ui` starts the Auth emulator, the Firestore emulator, a fixed dataset, and the dev server. It does not use the production Firebase project or the OpenAI API. `npm start` and `npm run build` are unchanged.

Sign in at http://localhost:3000 with `tester@example.com` / `tester-pass-1`. The account has 2 AI credits and 1 text credit. The sets are Küche (high mastery), Reise (low mastery), and Neu (empty). Generated cards and add-from-text translations are fixtures.

Stop it with Ctrl+C in that terminal, or from another terminal:

```bash
npm run test:ui:stop
```

If the emulator flag is on and either emulator is down, the app stops and does not open the production project.

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)
