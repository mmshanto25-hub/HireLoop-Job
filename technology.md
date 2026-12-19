# HireLoop-এর প্রযুক্তি ও API

এই নথিতে repository-র বর্তমান কোড ও package configuration দেখে HireLoop-এ ব্যবহৃত প্রযুক্তি, API-এর ধরন এবং বাহ্যিক সার্ভিসগুলো সংক্ষেপে তুলে ধরা হয়েছে।

## প্রকল্পের সারাংশ

HireLoop একটি full-stack চাকরি খোঁজা ও নিয়োগ প্ল্যাটফর্ম। এটি npm workspaces-ভিত্তিক monorepo: web frontend, API backend এবং frontend/backend-এ ব্যবহৃত shared TypeScript package একই repository-তে আছে।

## Frontend

| ক্ষেত্র                    | প্রযুক্তি / ব্যবহার                     |
| -------------------------- | --------------------------------------- |
| UI                         | React 18                                |
| ভাষা                       | TypeScript                              |
| Build ও development server | Vite 5                                  |
| Styling                    | Tailwind CSS 4                          |
| Routing                    | React Router DOM 7                      |
| Server state ও API data    | TanStack React Query 5                  |
| Client-side state          | Zustand 5                               |
| Form                       | React Hook Form ও `@hookform/resolvers` |
| UI primitives              | Radix UI                                |
| Animation                  | Framer Motion                           |
| Icon                       | Lucide React                            |
| Notification               | Sonner                                  |
| Class/style utilities      | `clsx`, `tailwind-merge`                |
| Test                       | Vitest, Testing Library, jsdom          |

Frontend-এ `fetch` দিয়ে backend-এ request পাঠানো হয়। JSON request-গুলোর জন্য একটি shared API client আছে; ফাইল আপলোডের জন্য multipart `FormData` ব্যবহার করা হয়।

## Backend

| ক্ষেত্র                      | প্রযুক্তি / ব্যবহার                              |
| ---------------------------- | ------------------------------------------------ |
| Runtime                      | Node.js (root `package.json` অনুযায়ী `>=22.9.0`) |
| ভাষা                         | TypeScript                                       |
| HTTP server ও routing        | Express 4                                        |
| Database                     | MongoDB                                          |
| MongoDB ODM                  | Mongoose 8                                       |
| Validation                   | Zod                                              |
| Authentication token         | `jose` (JWT)                                     |
| Password hashing             | `bcryptjs`                                       |
| Cookie/CORS/security headers | `cookie-parser`, `cors`, Helmet                  |
| Rate limiting                | `express-rate-limit`                             |
| Upload handling              | Multer                                           |
| Logging                      | Pino ও `pino-http`                               |
| Development runner           | `tsx`                                            |
| Test                         | Vitest, Supertest                                |

Backend-এ route, controller, service ও model আলাদা স্তরে সাজানো। MongoDB সংযোগ Mongoose দিয়ে করা হয়।

## Shared package ও repository tooling

- `packages/shared` frontend ও backend-এর মধ্যে TypeScript type, domain constant এবং Zod schema ভাগ করে।
- npm workspaces দিয়ে `apps/web`, `apps/api` ও `packages/shared` পরিচালিত হয়।
- TypeScript, ESLint ও Prettier দিয়ে type-check, lint ও formatting করা হয়।

## API-এর ধরন

### 1. নিজস্ব REST API

Backend-এর নিজস্ব API হলো versioned REST API:

```text
/api/v1
```

Resource-ভিত্তিক route এবং HTTP method—যেমন `GET`, `POST`, `PATCH`, `PUT`, `DELETE`—ব্যবহার করা হয়। সাধারণ request/response JSON; response-এ success/error envelope ব্যবহৃত হয়। Authentication-এ browser cookie পাঠাতে `credentials: include` ব্যবহার করা হয়। পরিবর্তনকারী request-এ CSRF header-ও পাঠানো হয়।

প্রধান API route group:

| Prefix                                        | কাজ                                                                                            |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `/api/v1/health`                              | Health ও readiness পরীক্ষা                                                                     |
| `/api/v1/auth`                                | নিবন্ধন, login/logout, session refresh, email verification, password recovery ও Google sign-in |
| `/api/v1/admin`                               | প্রশাসনিক কার্যক্রম                                                                            |
| `/api/v1/profiles`                            | seeker/recruiter profile এবং profile file                                                      |
| `/api/v1/companies`                           | কোম্পানি তথ্য ও ব্যবস্থাপনা                                                                    |
| `/api/v1/jobs`                                | চাকরি খোঁজা, job management এবং job application                                                |
| `/api/v1/applications`                        | আবেদন ব্যবস্থাপনা                                                                              |
| `/api/v1/saved-jobs`                          | সংরক্ষিত চাকরি                                                                                 |
| `/api/v1/notifications`                       | notification                                                                                   |
| `/api/v1/messages`                            | message ও conversation                                                                         |
| `/api/v1/dashboard`                           | role-ভিত্তিক dashboard এবং analytics                                                           |
| `/api/v1/open-source-work`                    | open-source project/work পোস্ট ও collaboration                                                 |
| `/api/v1/content` এবং `/api/v1/admin/content` | public ও admin site content                                                                    |
| `/api/v1/upload`, `/api/v1/uploads`           | upload এবং stored asset access                                                                 |

Development-এ Vite-এর `/api` proxy frontend থেকে backend-এ request forward করে। API client `VITE_API_URL` থাকলে সেটি API origin হিসেবে নেয়।

### 2. Multipart file upload API

Avatar, company logo, resume এবং open-source work-এর media আপলোডে `multipart/form-data` ব্যবহৃত হয়। Browser boundary-সহ `Content-Type` নিজে সেট করে। Backend-এ Multer upload সামলায়; configured upload flow অনুযায়ী file Cloudinary বা local `uploads` storage-এ রাখা হয়।

### 3. বাহ্যিক API ও service

| Service/API                       | ধরন                                                   | ব্যবহার                                                                     |
| --------------------------------- | ----------------------------------------------------- | --------------------------------------------------------------------------- |
| Google OpenID Connect / OAuth 2.0 | OAuth authorization-code flow                         | Google sign-in; backend authorization code বিনিময় ও ID token যাচাই করে      |
| Cloudinary                        | Media storage/upload API                              | Avatar, logo, resume ও project media upload, delivery এবং প্রয়োজনমতো delete |
| Resend                            | Email HTTP API (`POST https://api.resend.com/emails`) | Email verification ও password recovery-সহ transactional email পাঠানো        |
| Google Fonts                      | Font asset service                                    | Frontend-এ Manrope ও Sora font লোড                                          |

Email provider `console` হলে development-এ email terminal-এ দেখানো হয়। Production configuration-এ `resend` আবশ্যক। Google sign-in চালু করতে Google OAuth credentials ও callback URL configure করতে হয়।

## Authentication ও নিরাপত্তা সংক্ষেপ

- Login/session token HTTP-only cookie-তে ব্যবহৃত হয়; frontend token নিজে সংরক্ষণ করে না।
- Write request-এ CSRF token header পাঠানো হয়।
- API-তে CORS origin allow-list, Helmet security headers, request ID, rate limiting এবং role/resource authorization middleware আছে।
- Resume private local storage-এ বা Cloudinary-তে থাকতে পারে; access backend-এর authorization flow দিয়ে নিয়ন্ত্রিত হয়।

## AI/API বিষয়ে

বর্তমান repository-তে OpenAI, Gemini বা অন্য কোনো LLM/AI provider-এর API client/configuration পাওয়া যায়নি। Seeker dashboard-এর job recommendation seeker-এর skill-এর সঙ্গে job-এর skill মেলানো MongoDB query এবং featured/recent job-এর sorting দিয়ে তৈরি; এটি external AI API-নির্ভর নয়।

## সংক্ষেপে

- **Frontend:** React + TypeScript + Vite + Tailwind CSS
- **Backend:** Node.js + Express + TypeScript
- **Database:** MongoDB + Mongoose
- **মূল API:** JSON-ভিত্তিক versioned REST API
- **বাহ্যিক integration:** Google OAuth, Cloudinary, Resend এবং Google Fonts
- **AI integration:** বর্তমান কোডে external AI/LLM API নেই
