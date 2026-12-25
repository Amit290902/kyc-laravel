<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Worth Market Research</title>
    @php
        $adminFavicon = \App\Models\Setting::get('admin_favicon') ?: (\App\Models\Setting::get('site_favicon') ?: asset('favicon.ico'));
        $adminLogo = \App\Models\Setting::get('admin_logo') ?: '/admin-logo-white.png';
    @endphp
    <link rel="icon" href="{{ $adminFavicon }}">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,600&family=Manrope:wght@600;700;800&display=swap" rel="stylesheet">
    <style>
        body {
            margin: 0;
            font-family: 'Plus Jakarta Sans', 'Manrope', sans-serif;
            background: #141f2d;
            color: #e2e8f0;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            padding: 20px;
            box-sizing: border-box;
        }
        .card {
            background: #1c2a3d;
            border: 1px solid #2a3d55;
            border-radius: 16px;
            padding: 40px;
            max-width: 520px;
            width: 100%;
            text-align: center;
            box-shadow: 0 20px 40px rgba(0,0,0,0.3);
        }
        .logo {
            display: inline-flex;
            align-items: center;
            gap: 10px;
            font-family: 'Manrope', sans-serif;
            font-size: 28px;
            font-weight: 800;
            color: #fff;
            margin-bottom: 24px;
        }
        .logo-icon {
            width: 36px;
            height: 36px;
            background: linear-gradient(135deg, #10b981, #059669);
            border-radius: 10px;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #fff;
            font-weight: 800;
        }
        h1 {
            font-size: 24px;
            margin-bottom: 12px;
            color: #fff;
        }
        p {
            color: #94a3b8;
            font-size: 14px;
            line-height: 1.6;
            margin-bottom: 24px;
        }
        .badge {
            display: inline-block;
            background: rgba(16, 185, 129, 0.15);
            color: #34d399;
            padding: 6px 14px;
            border-radius: 9999px;
            font-size: 13px;
            font-weight: 600;
            margin-bottom: 20px;
        }
        .btn {
            display: inline-block;
            background: #10b981;
            color: #fff;
            padding: 12px 24px;
            border-radius: 8px;
            text-decoration: none;
            font-weight: 600;
            font-size: 14px;
            transition: 0.2s;
        }
        .btn:hover {
            background: #059669;
        }
        code {
            background: #0f172a;
            padding: 3px 8px;
            border-radius: 6px;
            color: #38bdf8;
            font-size: 13px;
        }
    </style>
</head>
<body>
    <div class="card">
        <div style="margin-bottom: 24px;">
            <img src="{{ $adminLogo }}" alt="Worth Market Research" style="max-width: 220px; height: auto; display: inline-block;">
        </div>
        <div class="badge">Super Admin Route Verified: {{ $secretCode }}</div>
        <h1>Worth Market Research Super Admin Portal Ready</h1>
        <p>
            You have accessed the authorized Super Admin route. If developing locally, run the Next.js dev server at:
        </p>
        <p>
            <a class="btn" href="http://localhost:3000/{{ $secretCode }}" target="_blank">Open Worth Market Research Super Admin Panel</a>
        </p>
        <p style="font-size: 12px; color: #64748b;">
            To deploy Next.js inside Laravel without Node.js, run:<br>
            <code>php artisan admin:export</code>
        </p>
    </div>
</body>
</html>
