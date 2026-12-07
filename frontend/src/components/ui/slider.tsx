import { Slider as SliderPrimitive } from "radix-ui"
import * as React from "react"

import { cn } from "@/lib/utils"

function Slider({ className, value, defaultValue, thumbLabels = [], ...props }: React.ComponentProps<typeof SliderPrimitive.Root> & { thumbLabels?: string[] }) {
  const count = (value ?? defaultValue ?? [0]).length
  return (
    <SliderPrimitive.Root data-slot="slider" value={value} defaultValue={defaultValue}
      className={cn("relative flex w-full touch-none select-none items-center py-2", className)} {...props}>
      <SliderPrimitive.Track className="relative h-1 w-full grow overflow-hidden rounded-full bg-sand">
        <SliderPrimitive.Range className="absolute h-full bg-rust" />
      </SliderPrimitive.Track>
      {Array.from({ length: count }, (_, i) => (
        <SliderPrimitive.Thumb key={i} aria-label={thumbLabels[i]}
          className="block size-[18px] rounded-full border-2 border-rust bg-paper shadow-[0_1px_3px_rgb(0_0_0/0.15)] transition-[box-shadow] hover:ring-4 hover:ring-rust/15 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rust/25" />
      ))}
    </SliderPrimitive.Root>
  )
}

export { Slider }
