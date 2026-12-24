<x-layouts.app
    title="404 — Page Not Found | Worth Market Research"
    description="The page you requested could not be located on Worth Market Research."
>
    <section class="section" style="min-height: 60vh; display: flex; align-items: center;">
        <div class="wrap" style="text-align: center; maxWidth: 680px; margin: 0 auto;">
            <x-eyebrow>404 — PAGE NOT FOUND</x-eyebrow>
            <h1 style="font-size: clamp(2rem, 5vw, 3.2rem); margin: 18px 0; font-family: 'Plus Jakarta Sans', 'Manrope', sans-serif; font-weight: 700;">
                Looking for Market Direction?
            </h1>
            <p style="color: var(--muted); font-size: 1.1rem; margin-bottom: 32px; line-height: 1.6;">
                The page you requested could not be located. It might have been moved, updated, or the link may be outdated.
            </p>
            <div style="display: flex; gap: 16px; justify-content: center; flex-wrap: wrap;">
                <a href="{{ route('home') }}" class="gold-btn big">
                    Return to Home <x-arrow />
                </a>
                <a href="{{ app(\App\Services\SiteDataService::class)->getPrimaryServiceUrl() }}" class="outline-btn">
                    Explore Services
                </a>
            </div>
        </div>
    </section>
</x-layouts.app>
