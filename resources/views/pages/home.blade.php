<x-layouts.app
    title="Worth Market Research | SEBI-Registered Market Intelligence"
>
    <x-home.hero :content="$content ?? []" />
    <x-home.stats :content="$content ?? []" />
    <x-home.service-cards :flagship-services="$flagshipServices ?? null" />
    <x-home.about-band :content="$content ?? []" />
    <x-home.insight-band :content="$content ?? []" />
    <x-home.why-choose-us :content="$content ?? []" />
    <x-home.articles />
    <x-home.testimonials />
</x-layouts.app>
