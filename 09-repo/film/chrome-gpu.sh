#!/bin/bash
a=()
for x in "$@"; do [ "$x" = --use-angle=default ] || [ "$x" = --enable-unsafe-swiftshader ] || a+=("$x"); done
exec /usr/bin/google-chrome-stable --use-gl=angle --use-angle=gl-egl "${a[@]}"
