This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

### 로컬 미리보기

Node.js 24와 pnpm 설치 후 `nsrp-next` 폴더에서 실행합니다.

```bash
pnpm install --frozen-lockfile
pnpm preview
```

[로컬 미리보기](http://127.0.0.1:3000/)에서 확인합니다. 철도도트 목록과 안내 규정은 포함된 공개 데이터 사본을 사용합니다. 철도도트 상세 정보와 일부 로고는 공개 사이트 연결이 필요합니다. 공지와 제작의뢰 화면은 로컬 검토용입니다.

### Development server

For development against an authorized data source, set the variables in `.env.example` in your local environment, then run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

The public homepage is in `app/(public)/page.tsx`. The page auto-updates as you edit the file.

This project loads Pretendard locally with `next/font`.

### GitHub Pages

`pnpm build:pages` creates the static site in `pages-out` for the `/-` project URL.
The build reads public railway details and notices from the official site and
uses the included railway catalog and guide. The Pages inquiry form posts to
the official site's intake endpoint and displays its response. Inquiry lookup
opens on the official site. Canonical and sharing URLs use the GitHub Pages
origin by default. Set `NEXT_PUBLIC_NSRP_PAGES_ORIGIN` for a different host.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
