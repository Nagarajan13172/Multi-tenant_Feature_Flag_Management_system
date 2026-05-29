import { Toaster as Sonner, type ToasterProps } from "sonner"

// Light-themed toaster. (The shadcn default wires this to next-themes; we keep a
// single light theme here since these apps don't ship a dark-mode toggle.)
function Toaster({ ...props }: ToasterProps) {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      position="top-right"
      richColors
      closeButton
      {...props}
    />
  )
}

export { Toaster }
