{{--
  From Uiverse.io by vishnupprajapat - https://uiverse.io/vishnupprajapat/wicked-catfish-29
  MIT License, Copyright (c) vishnupprajapat
--}}
@props([
    'id',
    'name' => null,
    'value' => null,
    'required' => false,
    'checked' => false,
    'wrapperClass' => '',
    'labelClass' => '',
])

<div {{ $attributes->merge(['class' => trim('uiverse-checkbox-wrapper ' . $wrapperClass)]) }}>
    <input
        type="checkbox"
        id="{{ $id }}"
        @if($name) name="{{ $name }}" @endif
        @if(!is_null($value)) value="{{ $value }}" @endif
        class="uiverse-inp-cbx"
        @if($required) required @endif
        @if($checked) checked @endif
    />
    <label for="{{ $id }}" class="{{ trim('uiverse-cbx ' . $labelClass) }}">
        <span>
            <svg viewBox="0 0 12 10" height="10px" width="12px">
                <polyline points="1.5 6 4.5 9 10.5 1"></polyline>
            </svg>
        </span>
        <span>{{ $slot }}</span>
    </label>
</div>
