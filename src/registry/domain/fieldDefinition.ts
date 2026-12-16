interface BaseField {
    name: string;
    label: string;
    required?: boolean;
    pattern?: string;
}

export type Field = BaseField &
    (
        | {
              type: 'text' | 'date' | 'email' | 'tel' | 'textarea';
              maxLength?: number;
              min?: string;
              max?: string;
          }
        | { type: 'select'; options: readonly string[] }
    );
