#!/bin/bash
cd -- "$(dirname -- "$0")" || exit 1
exec /bin/bash ./Launch_DMS.command --simulator
