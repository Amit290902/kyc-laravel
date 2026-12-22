import Swal from 'sweetalert2';

const toaster = Swal.mixin({ toast: true, position: 'top-end', showConfirmButton: false, timer: 3500, timerProgressBar: true, didOpen: element => { element.onmouseenter = Swal.stopTimer; element.onmouseleave = Swal.resumeTimer; } });
export const toast = (title: string, icon: 'success' | 'error' | 'warning' | 'info' = 'success') => toaster.fire({
  titleText: title,
  icon,
  // Native modal dialogs are in the browser top layer; error toasts must be inside it.
  target: (icon === 'error' || icon === 'warning') ? document.querySelector<HTMLDialogElement>('dialog[open]') ?? document.body : document.body,
});
export async function confirmDelete(titleText = 'Are you sure you want to delete this record?', text?: string) {
  const result = await Swal.fire({
    titleText,
    text,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Yes, Delete',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#ef4444',
    cancelButtonColor: '#94a3b8',
    reverseButtons: true,
    width: '380px',
    padding: '24px 20px',
    customClass: {
      popup: 'swal2-compact-delete',
      title: 'swal2-compact-title',
      confirmButton: 'swal2-compact-confirm',
      cancelButton: 'swal2-compact-cancel',
    },
  });
  return result.isConfirmed;
}
