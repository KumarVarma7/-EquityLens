# Deployment guide (candidate only)
1. Extract this archive into a new working folder; retain original backup.
2. Copy your existing .env.local into the project root. See .env.example. Never commit secrets.
3. Install Node 22 and run npm ci, npm run typecheck, npm run build, npm run start.
4. Verify all routes and authentication locally. Review supabase/schema.sql before applying; existing schema may conflict with policies. Cloud integration remains incomplete.
5. Configure Supabase Site URL and redirect allowlist for actual local and deployment URLs; enable email verification and configure SMTP as needed.
6. Confirm market data licensing and redistribution rights. Yahoo endpoints are unofficial and can fail; fundamentals may be absent.
7. Only after completing DEVELOPMENT_STATUS.md blockers, push source to GitHub and import into Vercel. Configure server-side environment variables in Vercel. Check plan terms and limits.
8. Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
9. Stop all development servers before building, then run `npm run start` for local production verification.
10. `/nifty50` is based on the NSE Indices CSV and Yahoo-compatible quote responses. Confirm provider redistribution terms before deployment.
