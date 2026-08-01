import { Toaster as Sonner, toast } from "sonner"

const Toaster = ({
  ...props
}) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-white group-[.toaster]:text-bark-800 group-[.toaster]:border-cream-200 group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-bark-400",
          actionButton:
            "group-[.toast]:bg-bark-800 group-[.toast]:text-cream-100",
          cancelButton:
            "group-[.toast]:bg-cream-100 group-[.toast]:text-bark-600",
        },
      }}
      {...props} />
  );
}

export { Toaster, toast }
