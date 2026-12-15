# SkillSwap ko GitHub par daalo aur Vercel par deploy karo

**Shared accounts ke liye** persistent disk wala Node 24 server chahiye. WEB service mein `node server.js` chalao, HOST=0.0.0.0 aur DB_FILE=/data/exchange.json set karo agar mounted disk /data hai. HTTPS enable karo. SQLite file, demo database aur .env GitHub par upload mat karo. Neeche ke Vercel steps sirf browser-local demo aur tutor ke liye hain.

Is project ke liye build step ki zaroorat nahi hai. Vercel par app static site ke roop mein chalegi aur `/api/tutor` AI Tutor ka server endpoint hoga.

## 1. ZIP download aur extract

`Universe.zip` ko download karke unzip karo. Extracted `Universe` folder ke andar `index.html`, `app.js`, `engine.js`, `style.css`, `api/` aur `assets/` dikhne chahiye. `api/` aur `assets/` folders ko alag mat karna.

## 2. GitHub par code publish karo

GitHub Desktop sabse seedha tareeka hai. App ko [GitHub Desktop](https://desktop.github.com/) se install karke apne GitHub account mein sign in karo.

1. GitHub Desktop mein **File → New repository…** kholo. Repository ka naam `skillswap-final` rakho. Local path mein ek aasaan parent folder, jaise `Documents/Codex-Projects`, chuno. **Create repository** dabao.
2. Finder mein extracted `Universe` folder kholo. Uske andar ki saari files aur folders ko GitHub Desktop ne abhi banaye hue `skillswap-final` repository folder mein copy karo. `.env` ya `.skillswap-exchange.json` copy mat karo; `.gitignore` inhe rokta hai.
3. GitHub Desktop par wapas aao. Changes dikhne ke baad Summary mein `Add final SkillSwap app` likho aur **Commit to main** dabao.
4. Upar **Publish repository** dabao. Agar instructor ko source dekhna hai, **Keep this code private** ko uncheck karke repository public rakho. Phir **Publish repository** dabao.
5. GitHub page kholkar check karo ki `index.html`, `api/tutor.mjs` aur `assets/` dikh rahe hain. `.env` ya koi real API key kabhi upload nahi honi chahiye.

GitHub ke official steps: [new repository banana aur publish karna](https://docs.github.com/en/desktop/overview/creating-your-first-repository-using-github-desktop) aur [existing project add karna](https://docs.github.com/en/desktop/adding-and-cloning-repositories/adding-an-existing-project-to-github-using-github-desktop?platform=mac).

## 3. Vercel ko GitHub se jodo

1. [Vercel](https://vercel.com/) par sign in karke **Add New → Project** chuno.
2. GitHub account connect karo, `skillswap-final` repository ke saamne **Import** dabao.
3. Project settings mein ye values rakho:

   - **Framework Preset:** Other
   - **Root Directory:** `.` (repository root)
   - **Build Command:** blank / no override
   - **Output Directory:** `.`
   - **Install Command:** blank

4. **Deploy** dabao. Vercel public URL dega, jaise `https://skillswap-final-....vercel.app`. `api/tutor.mjs` ko Vercel Node Function ke roop mein pehchanega; `server.js` ko Vercel par start karne ki zaroorat nahi hai.

Vercel ke [static/no-build output rules](https://vercel.com/docs/builds/configure-a-build) aur [`/api` Node Functions](https://vercel.com/docs/functions/runtimes/node-js) dekho.

## 4. AI Tutor ke liye key set karo

API key is build workspace mein maujood nahi hai. Isliye browser mein SkillSwap ke cancellation, credits, booking, rating, password aur reset rules ka turant guide jawab milta hai. Khule-ended AI answers tab chalu honge jab tum apni key Vercel mein daaloge.

1. [OpenAI API keys](https://platform.openai.com/api-keys) par apne API account se key banao. Key ko GitHub code, `app.js`, README, screenshot, ya chat message mein paste mat karo.
2. Vercel dashboard mein project kholo → **Settings → Environment Variables → Add New**.
3. Key `OPENAI_API_KEY` aur value apni API key set karo. **Production** chuno; Preview/Development mein bhi AI chahiye to un environments ko bhi select karo.
4. **Save** karo. Optional model variable `OPENAI_MODEL` ko `gpt-4.1-mini` rakh sakte ho; ye default bhi hai.
5. **Deployments** tab mein latest deployment ko **Redeploy** karo, phir public URL par AI Tutor se ek sawal poochho.

Key browser ko nahi bheji jaati; Vercel function server se [OpenAI Responses API](https://developers.openai.com/api/docs/guides/text?site_locale=en) call karta hai. Default model `gpt-4.1-mini` hai ([model details](https://developers.openai.com/api/docs/models/gpt-4.1-mini?site_locale=en)). API usage tumhare OpenAI account par charge ho sakta hai. [Vercel variables ka official setup](https://vercel.com/docs/environment-variables/managing-environment-variables).

## 5. Public link ko verify karo

Deploy ke baad link ko private/incognito window mein kholo. Koi login gate nahi aana chahiye. Ye checks kar lo:

1. Marketplace par 16 offers aur roll number **2601010037** dikhte hain.
2. Search, category/level filters, sorting, For you aur Saved try karo.
3. Ari Sen se Python slot book karke 10 se 7 credits, unique booking ID aur My Sessions mein entry verify karo. Cancel karne par slot release aur refund/ledger verify karo.
4. Refresh karke booking state bachi hai ya nahi check karo. Browser ke andar refresh persistence rahegi.
5. AI Tutor mein “What happens if I cancel?” poochho. Key configure ho to open-ended jawab; bina key ke instant SkillSwap rule guide milega.
6. Phone width par header, forms aur landscape slider check karo. Scene ko slider/arrow keys se move karo; right side ke landscape par drag bhi kar sakte ho.

### Deployment ke baare mein zaroori baat

Vercel edition mein exchange data browser ke local storage mein hota hai. Isliye bookings ek device/browser ke beech sync nahi hoti. Local `node server.js` edition JSON file aur live updates ke saath ek chhote shared demo ke liye hai. Vercel serverless functions ke liye us disk-backed database ko jaisa hai waisa deploy nahi kiya gaya. Browser-local account bhi prototype hai, production sign-in service nahi. PDF ka public no-login marketplace isi tarah available rehta hai.

Vercel GitHub repo ke har push par deployment banata hai; `main` branch production branch hoti hai. [Automatic deployment ka official page](https://vercel.com/docs/git).

## 6. Evaluation submission mein kya dena hai

- Public Vercel URL.
- GitHub repository URL ya `Universe.zip`.
- `SUBMISSION-NOTE.md` mein AI, account aur test limitations ka note.
- Demo mein booking, full/partial refund, 3-booking limit, mentor completion, one-time rating aur refresh persistence dikhao.

Current PDF rubric se alignment: Marketplace 15, wallet/ledger 15, booking 20, sessions/cancel/rating 15, Mentor Desk 10, responsive design 10, deployment 5, explanation 10. Account optional hai; evaluator bina sign-in seedha Marketplace par aa sakta hai.
