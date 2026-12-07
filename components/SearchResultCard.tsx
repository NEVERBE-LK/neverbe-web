import Image from "@/src/compat/Image";
import Link from "@/src/compat/Link";
import type { Product } from "@/interfaces/Product";
import { calculateFinalPrice, getDiscountType, getDiscountColorClass } from "@/utils/pricing";
import { usePromotionsContext } from "./PromotionsProvider";
export default function SearchResultCard({item,onClick,variant="list"}:{item:Product;onClick:()=>void;variant?:"list"|"card"}){
 const {getPromotionForProduct}=usePromotionsContext();
 const promo=getPromotionForProduct(item.id,item.variants?.[0]?.variantId);
 const price=calculateFinalPrice(item,promo);
 const discountType=getDiscountType(item,promo);
 const discountColorClass=getDiscountColorClass(discountType);
 const isSoldOut=!item.inStock;
 return <Link href={`/collections/products/${item.id}`} onClick={onClick} className={`commerce-search-result ${variant==="card"?"is-card":""} ${isSoldOut?"is-sold-out":""}`}><div><Image src={item.thumbnail?.url||"/collection-placeholder.png"} alt={item.name} fill sizes={variant==="card"?"180px":"64px"}/>{isSoldOut&&<span className="commerce-sold-out-bar">Sold out</span>}</div><section><p>{item.category?.replaceAll("-"," ")}</p><h3>{item.name}</h3><strong className={isSoldOut?"text-muted":discountColorClass}>{isSoldOut?`Sold out · LKR ${price.toLocaleString("en-LK")}`:`LKR ${price.toLocaleString("en-LK")}`}</strong></section></Link>;
}
