import type { EntityField } from "../services/entityApi";
export interface DynamicFormSchema {
    formName: string;
    entityName: string;
    fields: EntityField[];
    }
    
 export type DynamicFormValues=Record<string, unknown>;   

