<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Worth Market Research</title>
    @php
        $siteFavicon = \App\Models\Setting::get('site_favicon') ?: asset('favicon.ico');
        $siteLogo = \App\Models\Setting::get('site_logo') ?: '/logo.png';
    @endphp
    <link rel="icon" href="{{ $siteFavicon }}">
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
            font-size: 26px;
            font-weight: 800;
            color: #fff;
            margin-bottom: 20px;
        }
        .badge {
            display: inline-block;
            background: rgba(212, 175, 55, 0.15);
            color: #f59e0b;
            border: 1px solid rgba(212, 175, 55, 0.3);
            font-size: 11px;
            padding: 4px 12px;
            border-radius: 20px;
            font-weight: 600;
            margin-bottom: 12px;
        }
        h1 {
            font-size: 22px;
            margin: 0 0 10px;
            color: #fff;
        }
        p {
            color: #94a3b8;
            font-size: 14px;
            line-height: 1.6;
            margin: 0 0 24px;
        }
        .btn {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            background: linear-gradient(135deg, #d4af37, #b8860b);
            color: #0f172a;
            font-weight: 700;
            padding: 12px 24px;
            border-radius: 10px;
            text-decoration: none;
            font-size: 14px;
            border: none;
            cursor: pointer;
        }
    </style>
</head>
<body>
    <div class="card">
        <div class="badge">CLIENT PORTAL ACCESS</div>
        <div class="logo">
            <span>Worth Market Research</span>
        </div>
        <h1>SEBI Regulatory Client Portal</h1>
        <p>
            Loading your high-security client workstation, active advisory feeds, and regulatory KYC dashboard…
        </p>
        <a href="/client" class="btn">Enter Client Workstation <x-arrow /></a>
    </div>
</body>
</html>
