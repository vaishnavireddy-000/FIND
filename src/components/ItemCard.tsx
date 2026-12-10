import { MapPin, PackageCheck, Search } from 'lucide-react';
import type { ItemReport } from '../types';

interface ItemCardProps {
  item: ItemReport;
  onSelect: (itemId: string) => void;
}

export function ItemCard({ item, onSelect }: ItemCardProps) {
  const hasImage = item.images && item.images.length > 0 && item.images[0];
  const typeLabel = item.itemType === 'lost' ? 'Lost Item' : 'Found Item';

  return (
    <article className="group bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl overflow-hidden transition-colors hover:border-[#9A7228]/60 dark:hover:border-[#D4AF6A]/60 flex flex-col">
      <div className="relative aspect-[4/3] bg-[#F4F1EA] dark:bg-[#1A1A20] overflow-hidden">
        {hasImage ? (
          <img
            src={item.images[0]}
            alt={item.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-gradient-to-br from-[#F4F1EA] to-[#E7E2D8] dark:from-[#16161B] dark:to-[#0F0F12] text-stone-500 dark:text-stone-400">
            {item.itemType === 'lost' ? (
              <Search className="w-8 h-8 mb-2 opacity-60" />
            ) : (
              <PackageCheck className="w-8 h-8 mb-2 opacity-60" />
            )}
            <span className="text-xs font-medium text-center">{item.category}</span>
          </div>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400 mb-1.5">
            <span
              className={
                item.itemType === 'lost'
                  ? 'font-semibold text-amber-700 dark:text-amber-400'
                  : 'font-semibold text-[#8A6623] dark:text-[#E5C98B]'
              }
            >
              {typeLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span>{item.category}</span>
            {item.isDemo && (
              <>
                <span aria-hidden="true">·</span>
                <span>Sample</span>
              </>
            )}
          </div>

          <h3 className="text-base font-semibold text-[#111114] dark:text-[#F5F2EB] line-clamp-1">
            {item.title}
          </h3>

          <p className="text-sm text-stone-600 dark:text-stone-300 mt-1.5 line-clamp-2 leading-relaxed">
            {item.description}
          </p>
        </div>

        <div className="pt-3 border-t border-[#E7E2D8] dark:border-[#272522] flex items-center justify-between gap-3">
          <div className="min-w-0 flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{item.city || item.location}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums shrink-0">{item.eventDate}</span>
          </div>

          <button
            type="button"
            onClick={() => onSelect(item.id)}
            aria-label={`View details for ${item.title}`}
            className="text-xs font-semibold text-[#8A6623] dark:text-[#E5C98B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            View Details
          </button>
        </div>
      </div>
    </article>
  );
}
