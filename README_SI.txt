DHANAJAYA CLOTHY - PREMIUM PRIVATE SHOP MANAGER

ඇතුළත් දේ:
- Premium dark green / gold responsive design
- Animated intro/loading screen සහ animated D monogram
- Owner login
- Online Supabase database
- Stock summary: ඉතිරි තොග, විකුණූ ප්‍රමාණය, අඩු/අවසන් තොග
- Quick Cash Sale
- දවසේ විකුණුම්, ලාභය, දිනය අනුව වාර්තා
- Mobile friendly layout සහ PWA manifest

SETUP (Phone එකෙන් කළ හැක):
1. Supabase.com හි project එකක් සාදන්න.
2. Authentication > Users තුළින් ඔබේ Owner user එක සාදන්න.
3. Owner user එකේ UUID එක copy කරගන්න.
4. SQL Editor එකේ schema.sql open කර, owner_user_id placeholder එක වෙනුවට UUID එක දමා SQL ධාවනය කරන්න. shop_owner_config row එක insert කිරීමට SQL එකේ අවසාන insert statement එක uncomment කර UUID එක දමන්න.
5. Authentication settings තුළ public sign-ups disable කරන්න.
6. Project Settings > API වෙතින් Project URL සහ anon/public key ලබාගෙන config.js හි අගයන් වෙනස් කරන්න.
7. config.js, index.html, style.css, app.js, manifest.webmanifest සියල්ල HTTPS hosting එකකට deploy කරන්න.
8. Login කර භාණ්ඩ ඇතුළත් කරන්න.

PRIVATE HOSTING:
- GitHub repository එක Private කළ හැක.
- නමුත් GitHub Pages public site එක private repository එකකින් deploy කළත් සාමාන්‍යයෙන් website එක public විය හැක; private site access GitHub plan/organization settings මත රඳා පවතී.
- Private source code + private login/data අවශ්‍ය නම් GitHub repo private තබා, access control සහිත hosting එකක් (උදා: Cloudflare Access / private deployment) භාවිත කරන්න. Hosting provider එකේ access restriction සකස් කරන තුරු site URL එක private යැයි නොසිතන්න.
- Supabase RLS policies owner_user_id UUID එකට bind කරப்பட்டுள்ளது.
- NEVER paste Supabase service_role/secret key into browser config.js.

IMPORTANT TECHNICAL NOTE:
මෙය front-end starter build. Quick sale-ன் sale header, sale item insert, stock update нь separate requests. Production useக்கு atomic database RPC transaction එකක් එක් කිරීම අත්‍යවශ්‍යයි; එක request එකක් අසාර්ථක වුවහොත් partial save විය හැක. Sale cancellation/stock reversal තවම implement කර නැත.
