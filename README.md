# Dr. Milletz™ — Gift From Mother Nature

Brand storefront foundation and admin scaffold built with **Next.js + TypeScript**, styled with the official Dr. Milletz logo and color template.

## Brand Color Template

| Section | Color Name | Hex |
| --- | --- | --- |
| Header | Deep Forest Green | `#1B3B2B` |
| Hero section | Warm Ivory | `#FAF6EE` |
| Main heading | Dark Green | `#143324` |
| Shop Now button | Deep Green / Ivory text | `#1E4D36` / `#FAF6EE` |
| Product cards | White / Natural Beige | `#FFFFFF` / `#F2E9D8` |
| Price highlights | Muted Gold | `#B89242` |
| Footer | Dark Forest Green | `#0F261B` |

## Platform Architecture

- **Frontend & Admin Dashboard**: Next.js 16 (App Router) + TypeScript + Tailwind CSS (`src/app/page.tsx`, `src/app/admin/page.tsx`)
- **Hosting**: Vercel (`vercel.json`)
- **Database & Security**: MongoDB (`src/lib/mongodb/*`, `src/proxy.ts`) + security headers (`next.config.ts`)
- **Excel / Google Sheets**: Excel `.xlsx` template export (`src/lib/export/excel.ts`, `src/app/api/export/excel/route.ts`) & Google Sheets readiness (`src/lib/export/google-sheets.ts`)

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your MongoDB and Google Sheets credentials.
3. Start the development server:
   ```bash
   npm run dev
   ```

## Add Ragi Choco Malt

With MongoDB configured in `.env.local`, run:

```bash
npm run add:ragi-choco-malt
```

This adds the 200g product at ₹250 with the supplied product images. The initial
stock is zero; set the actual inventory in Admin > Products before selling.
Running the command again will not duplicate or overwrite an existing product.
