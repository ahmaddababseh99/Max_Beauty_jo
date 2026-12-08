import Image from "next/image";
import type { BottleVM, ImageVM } from "@/lib/mappers";
import { Bottle } from "./Bottle";

/** The product photo from Strapi when there is one, otherwise the drawn bottle. Fills its (square) container.
 *  `alt=""` marks the photo as decorative where the product's name is already in the same link. */
export function ProductImage({ image, bottle, sizes, priority, className, alt }: {
  image: ImageVM | null;
  bottle: BottleVM;
  sizes: string;
  priority?: boolean;
  className?: string;
  alt?: string;
}) {
  if (image) {
    return (
      <Image
        className={[className, "w-full! h-full! object-contain!"].filter(Boolean).join(" ")}
        src={image.url}
        alt={alt ?? image.alt}
        width={image.width}
        height={image.height}
        sizes={sizes}
        priority={priority}
      />
    );
  }
  return <Bottle bottle={bottle} className={className} />;
}
