<div align="center">

# شبیه‌ساز تعاملی آزمایشگاه فیزیک ۲
### Physics II Interactive Laboratory Simulator — الکتریسیته، مغناطیس و مهندسی مواد

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-2dd4bf?style=for-the-badge&logo=githubpages&logoColor=white)](https://0antuosh0-create.github.io/physics2-lab-sim/)
[![React](https://img.shields.io/badge/React-19-149eca?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178c6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Vitest](https://img.shields.io/badge/Tests-24%20Passing-22c55e?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)

**[مشاهده نسخه زنده (Live Simulator) →](https://0antuosh0-create.github.io/physics2-lab-sim/)**

</div>

---

<div dir="rtl">

## معرفی پروژه

**شبیه‌ساز تعاملی آزمایشگاه فیزیک ۲** یک آزمایشگاه مجازی تحت‌وب منطبق با سرفصل‌های استاندارد کارشناسی مهندسی (وزارت علوم) است که با هدف آموزش **سیم‌بندی واقعی روی بردبورد**، کار با ابزارهای اندازه‌گیری آزمایشگاهی، تحلیل خطاهای رایج و پیوند دادن مفاهیم الکتریسیته و مغناطیس با **مهندسی مواد و متالورژی** طراحی شده است.

این شبیه‌ساز به‌جای پاسخ‌های ازپیش‌تعیین‌شده، از یک حلگر قطعی **تحلیل گرهی اصلاح‌شده (MNA)** در حوزه‌های جریان مستقیم (DC)، فازور متناوب (AC) و پاسخ گذرای زمانی (Transient) استفاده می‌کند تا رفتار مدار و قرائت ابزارها کاملاً واقعی محاسبه شود.

</div>

---

## Overview

A browser-based virtual physics and electrical measurements laboratory tailored to undergraduate engineering curricula, pairing a deterministic **Modified Nodal Analysis (MNA)** circuit solver with **830-point breadboard wiring**, **real-time fault diagnostics**, and **Materials Science & Metallurgy** integration.

---

<div dir="rtl">

## امکانات کلیدی

### ۱. بردبورد واقعی ۸۳۰ نقطه‌ای و تجهیزات آزمایشگاهی
- **بردبورد استاندارد ۸۳۰ نقطه‌ای:** مدل‌سازی دقیق اتصالات داخلی (ریل‌های تغذیه بالا و پایین، نوارهای عمودی ۵ تایی و شکاف عایق میانی DIP)، نمایش لحظه‌ای گره‌های هم‌پتانسیل هنگام هاور، قرائت ولتاژ گره DC و سیم‌کشی نقطه‌به‌نقطه با قابلیت انتخاب رنگ و انیمیشن جریان زنده.
- **منبع تغذیه DC (`PSU-2010`):** ولتاژ تنظیمی `0–20 V`، محدودیت جریان (`CC`)، انتخاب مقاومت درونی منبع (`r_s`) برای آزمایش اثر بارگذاری و جک‌های خروجی `PSU+` و `PSU-`.
- **مولتی‌متر دیجیتال True-RMS (`DMM-6500`):** سلکتور چرخان (`OFF`، `V DC`، `V AC`، `Ω`، `mA`، `10A`)، چهار جک فیزیکی مجزا (`V/Ω`، `COM`، `mA`، `10A`) و شبیه‌سازی واقعی سوختن و بازیابی فیوز در اثر اتصال اشتباه یا اضافه‌جریان.
- **ژنراتور تابع (`FG-120`):** تولید امواج سینوسی، مربعی و مثلثی در بازه فرکانسی `100 Hz – 12 kHz` با دامنه پیک‌پیک قابل تنظیم (`Vpp`).
- **اسیلوسکوپ دوکاناله (`DSO-2CH`):** پشتیبانی از حالت‌های `Y-T` و `X-Y` (منحنی لیساژو)، تنظیم خودکار (`Auto-Set`)، کنترل مجزای مقیاس ولتاژ و زمان (`V/div` و `Time/div`)، کرسر اندازه‌گیری تعاملی و نمایش اختلاف فاز (`Δφ`).
- **میز متحرک سیم‌لوله و پراب هال:** جابه‌جایی پیوسته پراب در امتداد محور سیم‌لوله و قرائت لحظه‌ای چگالی شار مغناطیسی بر حسب میلی‌تسلا (`mT`).

### ۲. دو حالت یادگیری و سامانه عیب‌یابی خودکار
- **حالت آموزش گام‌به‌گام:** پین‌های مبدأ و مقصد هر مرحله را به‌صورت چشمک‌زن مشخص می‌کند، از اتصالات نادرست جلوگیری کرده و پیشرفت کاربر را در فهرست مراحل و پنل تئوری ثبت می‌کند.
- **حالت تمرین آزاد و تشخیص خطا:** امکان سیم‌بندی آزادانه را فراهم می‌کند و به‌طور لحظه‌ای خطاهایی مانند اتصال کوتاه منبع تغذیه، بستن موازی آمپرمتر، انتخاب نادرست جک یا رنج مولتی‌متر، قطع بودن گیره زمین اسیلوسکوپ، اندازه‌گیری مقاومت روی مدار برقدار و پلاریته معکوس خازن الکترولیتی را با پیام تشخیصی دقیق به فارسی گزارش می‌دهد.

### ۳. حلگر مداری MNA و پیوند با مهندسی مواد و متالورژی
- **حلگر مداری دقیق:** حل گرهی DC خطی و غیرخطی (مدل گرمایش ژولی رشته تنگستن)، تحلیل فازور مختلط AC برای مدارهای RLC و تزویج مغناطیسی، و شبیه‌سازی گذرای پله‌به‌پله شارژ/دشارژ خازن با کلید SPDT.
- **بازرس مهندسی مواد (`MaterialInspector`):** هر قطعه روی بردبورد به شناسنامه متالورژیکی خود متصل است: مس آنیل‌شده (`Cu`)، آلومینیوم (`Al`)، نیکروم (`Ni80Cr20`)، منگنین (`Cu86Mn12Ni2`)، فیلم کربنی، تنگستن (`W`)، دی‌الکتریک‌های غیرقطبی پلی‌پروپیلن و اکسید آلومینیوم آندایزشده (`Al₂O₃`) و هسته‌های مغناطیسی هوا، فولاد سیلیکونی ورقه‌ورقه (`Fe-3.2%Si`) و فریت نرم (`Mn-Zn`).
- **تحلیل قانون ماتیسن و تلفات مغناطیسی:** مقایسه رانش دمایی پل وتستون بین سیم منگنین و مس در دماهای مختلف، بررسی رشد مقاومت ویژه تنگستن بر اثر پراکندگی الکترون-فونون (`ρ(T)/ρ₀`)، و مشاهده اثر نفوذپذیری هسته و تلفات گردابی بر ضریب کیفیت `Q` و نیروی محرکه القایی فارادی همراه با شماتیک زنده شبکه کریستالی.

### ۴. جدول داده‌ها، نمودار زنده و گزارش آزمایش چاپی
- ثبت مستقیم قرائت ابزارها در جدول آزمایش، رسم خودکار منحنی تجربی در کنار منحنی تئوری، و خروجی گزارش منظم و آماده چاپ (`LabReportModal`).

</div>

---

## Key Capabilities (English)

- **830-Point Breadboard & Bench Instruments:** Real internal strip connectivity, live DC node voltage hover telemetry, multi-color curved jumper wiring, `PSU-2010` (`0–20 V`, current limit & selectable $r_s$), `DMM-6500` (4 physical jacks, rotary dial, fuse blow/reset), `FG-120` (`100 Hz – 12 kHz`, Sine/Square/Triangle), `DSO-2CH` (`Y-T`, `X-Y` Lissajous, `Auto-Set`, cursor readout, $\Delta\varphi$), and a movable Hall-probe solenoid rig.
- **Dual Modes & Fault Diagnostics:** Step-by-step guided wiring locks vs. free-lab exploration with automated Persian fault detection (short circuits, parallel ammeter shorts, floating oscilloscope ground, wrong DMM jack/dial, reversed electrolytic polarity).
- **MNA Circuit Solver (`src/engine/mna.ts`):** Deterministic DC solver with iterative tungsten filament Joule-heating convergence, complex AC phasor solver (`src/engine/complex.ts`), and time-domain RC transient integration.
- **Materials Science & Metallurgy (`src/materials/materialsData.ts`):** Connects electrical circuit telemetry to crystal microstructure, Matthiessen's rule, temperature coefficient ($\alpha$), dielectric polarity, magnetic permeability ($\mu_r$), and eddy-current/hysteresis core losses across Air, Silicon Steel, and Mn-Zn Ferrite cores.

---

## سرفصل ۹ آزمایش | Experiment Curriculum

| کد | حوزه | عنوان آزمایش | مفاهیم کلیدی (Key Concepts) |
| :--- | :--- | :--- | :--- |
| `exp-01` | `DC` | آزمایش ۱: آشنایی با مولتی‌متر، منبع تغذیه و کد رنگی مقاومت‌ها | جک‌ها و رنج مولتی‌متر، کد ۴ نوار رنگ، معادل سری و موازی |
| `exp-02` | `DC` | آزمایش ۲: تحقیق قانون اهم و بررسی المان غیرخطی (لامپ رشته‌ای) | منحنی خطی اهمی در برابر گرمایش غیرخطی رشته تنگستن |
| `exp-03` | `DC` | آزمایش ۳: بررسی قوانین کیرشهف (KCL و KVL) در مدار چندحلقه | بقای جریان در گره‌ها و جمع جبری ولتاژ در حلقه‌های چندگانه |
| `exp-04` | `DC` | آزمایش ۴: پل وتستون و اندازه‌گیری دقیق مقاومت مجهول | تعادل پل، اندازه‌گیری `Rx` و رانش دمایی منگنین در برابر مس |
| `exp-05` | `DC` | آزمایش ۵: تعیین مقاومت درونی منبع تغذیه و اثر بارگذاری | افت ولتاژ ترمینال ($V_t = \varepsilon - I r_s$) تحت بار متغیر |
| `exp-06` | `AC` | آزمایش ۶: آشنایی با اسیلوسکوپ و ژنراتور تابع (امواج AC و لیساژو) | کالیبراسیون `Vpp`/`Vrms`، دوره تناوب و منحنی‌های فاز X-Y |
| `exp-07` | `Transient` | آزمایش ۷: شارژ و دشارژ خازن در مدار RC و تعیین ثابت زمانی τ | منحنی نمایی $V_C(t)$، ثابت زمانی $\tau = RC$ و ایمنی پلاریته خازن |
| `exp-08` | `AC` | آزمایش ۸: مدار RLC سری در جریان متناوب و پدیده تشدید (رزونانس) | فرکانس تشدید $f_0$، اختلاف فاز $\Delta\varphi$، پهنای باند و هسته‌های مغناطیسی |
| `exp-09` | `Magnetism` | آزمایش ۹: میدان مغناطیسی سیم‌لوله و قانون القای الکترومغناطیسی فارادی | پروفیل محوری $B(x)$ و نیروی محرکه القایی فارادی با هسته‌های مختلف |

---

## معماری پروژه | Architecture

```text
physics2-lab-sim/
├── .github/workflows/deploy.yml   # تست خودکار، بررسی تایپ‌اسکریپت و استقرار در GitHub Pages
├── index.html                     # سند پایه راست‌به‌چپ (fa, تم تیره پیش‌فرض Phosphor Lab)
├── src/
│   ├── App.tsx                    # هماهنگ‌کننده میز کار، مختصات پین‌ها و حلقه گذرای زمانی
│   ├── index.css                  # متغیرهای طراحی Phosphor Lab (حالت شب و روز)
│   ├── engine/                    # هسته محاسباتی و شبیه‌سازی مدار (Pure TypeScript)
│   │   ├── breadboard.ts          # مختصات ۸۳۰ پین و هم‌ارزی نوارهای بردبورد
│   │   ├── complex.ts             # محاسبات اعداد مختلط برای تحلیل فازور AC
│   │   ├── mna.ts                 # حلگر MNA در حالت‌های DC، AC و Transient
│   │   ├── diagnostics.ts         # قواعد تشخیص خطاهای سیم‌بندی و ایمنی ابزارها
│   │   ├── resistorColorCode.ts   # مبدل ۴ نوار کد رنگی مقاومت
│   │   └── __tests__/             # ۴ مجموعه تست Vitest (۲۴ تست واحد و تحلیلی)
│   ├── experiments/               # تعریف ۹ آزمایش، گام‌ها، سیم‌بندی مرجع و تنظیمات نمودار
│   ├── materials/                 # کاتالوگ خواص متالورژیکی و ریزساختار قطعات
│   └── components/
│       ├── instruments/           # پنل منبع تغذیه، مولتی‌متر، ژنراتور تابع، اسیلوسکوپ و سیم‌لوله
│       ├── workbench/             # بردبورد SVG، المان‌ها، لایه سیم‌ها، نوار عملیات و داک زیرین
│       ├── materials/             # بازرس متالورژی و نمودار زنده پراکندگی الکترون/شار
│       ├── layout/                # هدر، کاتالوگ آزمایش‌ها و کشوی تئوری
│       └── report/                # پنجره گزارش آزمایش، رسم نمودار و خروجی چاپ
└── vite.config.ts
```

---

## اجرا و توسعه محلی | Local Development

<div dir="rtl">

### پیش‌نیازها
- **Node.js** نسخه `20+` (در CI از نسخه `22` استفاده شده است)
- **npm** نسخه `10+`

</div>

```bash
# نصب وابستگی‌ها / Install dependencies
npm install

# اجرای سرور توسعه محلی / Start development server
npm run dev

# اجرای هر ۴ مجموعه تست (۲۴ تست) / Run all 4 Vitest suites (24 tests)
npm test

# بررسی تایپ‌اسکریپت و ساخت نسخه نهایی / Type-check & build for production
npm run build

# پیش‌نمایش نسخه نهایی / Preview production build
npm run preview
```

---

## مستندات تکمیلی | Documentation

- [RESEARCH_AND_SPEC.md](RESEARCH_AND_SPEC.md) — مستندات پژوهشی سرفصل آزمایش‌ها، مشخصات سیم‌بندی، خطاها و مدل MNA
- [ARCHITECTURE.md](ARCHITECTURE.md) — طراحی معماری سیستم، چیدمان RTL و ساختار کامپوننت‌ها
- [DESIGN_AND_MATERIALS_SPEC.md](DESIGN_AND_MATERIALS_SPEC.md) — سیستم طراحی بصری و نگاشت آموزشی مهندسی مواد

---

## لایسنس | License

این پروژه تحت مجوز **ISC** منتشر شده است ([package.json](package.json)).  
Released under the **ISC** License (see [package.json](package.json)).
