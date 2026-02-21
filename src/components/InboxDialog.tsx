import { useState } from "react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import {
  Mail,
  MailOpen,
  Trash2,
  CheckCheck,
  ArrowLeft,
  User,
  Phone,
  AtSign,
  Clock,
  Tag,
  Loader2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import {
  useContactMessages,
  useMarkMessageAsRead,
  useMarkAllMessagesAsRead,
  useDeleteMessage,
  type ContactMessage,
} from "@/hooks/useContactMessages";

interface InboxDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const InboxDialog = ({ open, onOpenChange }: InboxDialogProps) => {
  const [selectedMessage, setSelectedMessage] = useState<ContactMessage | null>(null);
  const { data: messages = [], isLoading } = useContactMessages();
  const markAsRead = useMarkMessageAsRead();
  const markAllAsRead = useMarkAllMessagesAsRead();
  const deleteMessage = useDeleteMessage();
  const { toast } = useToast();

  const handleSelectMessage = (message: ContactMessage) => {
    setSelectedMessage(message);
    if (!message.is_read) {
      markAsRead.mutate(message.id);
    }
  };

  const handleDelete = (messageId: string) => {
    deleteMessage.mutate(messageId, {
      onSuccess: () => {
        toast({ title: "Mesaj silindi" });
        if (selectedMessage?.id === messageId) {
          setSelectedMessage(null);
        }
      },
      onError: () => {
        toast({ title: "Hata", description: "Mesaj silinemedi", variant: "destructive" });
      },
    });
  };

  const handleMarkAllAsRead = () => {
    markAllAsRead.mutate(undefined, {
      onSuccess: () => {
        toast({ title: "Tüm mesajlar okundu olarak işaretlendi" });
      },
    });
  };

  const formatDate = (dateStr: string) => {
    try {
      return format(new Date(dateStr), "d MMM yyyy, HH:mm", { locale: tr });
    } catch {
      return dateStr;
    }
  };

  const unreadCount = messages.filter((m) => !m.is_read).length;

  return (
    <Dialog open={open} onOpenChange={(value) => {
      onOpenChange(value);
      if (!value) setSelectedMessage(null);
    }}>
      <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Gelen Mesajlar
              {unreadCount > 0 && (
                <span className="text-sm font-normal text-muted-foreground">
                  ({unreadCount} okunmamış)
                </span>
              )}
            </span>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleMarkAllAsRead}
                disabled={markAllAsRead.isPending}
              >
                <CheckCheck className="mr-1 h-4 w-4" />
                Tümünü Okundu İşaretle
              </Button>
            )}
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Mail className="h-12 w-12 mb-4 opacity-50" />
            <p>Henüz mesaj yok</p>
          </div>
        ) : selectedMessage ? (
          /* Mesaj Detay Görünümü */
          <div className="flex flex-col flex-1 overflow-hidden">
            <div className="flex items-center gap-2 mb-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedMessage(null)}
              >
                <ArrowLeft className="mr-1 h-4 w-4" />
                Geri
              </Button>
              <div className="flex-1" />
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive hover:text-destructive"
                onClick={() => handleDelete(selectedMessage.id)}
                disabled={deleteMessage.isPending}
              >
                <Trash2 className="mr-1 h-4 w-4" />
                Sil
              </Button>
            </div>

            <ScrollArea className="flex-1">
              <div className="space-y-4 pr-4">
                {selectedMessage.subject && (
                  <h3 className="text-lg font-semibold">{selectedMessage.subject}</h3>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <User className="h-4 w-4" />
                    <span className="font-medium text-foreground">{selectedMessage.name}</span>
                  </div>
                  {selectedMessage.email && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <AtSign className="h-4 w-4" />
                      <a href={`mailto:${selectedMessage.email}`} className="text-primary hover:underline">
                        {selectedMessage.email}
                      </a>
                    </div>
                  )}
                  {selectedMessage.phone && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-4 w-4" />
                      <a href={`tel:${selectedMessage.phone}`} className="text-primary hover:underline">
                        {selectedMessage.phone}
                      </a>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    <span>{formatDate(selectedMessage.created_at)}</span>
                  </div>
                </div>

                <Separator />

                <div className="whitespace-pre-wrap text-sm leading-relaxed">
                  {selectedMessage.message}
                </div>
              </div>
            </ScrollArea>
          </div>
        ) : (
          /* Mesaj Listesi */
          <ScrollArea className="flex-1 -mx-2">
            <div className="space-y-1 px-2">
              {messages.map((message) => (
                <button
                  key={message.id}
                  onClick={() => handleSelectMessage(message)}
                  className={`w-full text-left px-4 py-3 rounded-lg transition-colors hover:bg-accent/50 flex items-start gap-3 ${
                    !message.is_read ? "bg-accent/30" : ""
                  }`}
                >
                  <div className="mt-0.5">
                    {message.is_read ? (
                      <MailOpen className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Mail className="h-4 w-4 text-primary" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-sm truncate ${!message.is_read ? "font-semibold" : ""}`}>
                        {message.name}
                      </span>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(message.created_at)}
                      </span>
                    </div>
                    {message.subject && (
                      <p className={`text-sm truncate ${!message.is_read ? "font-medium" : "text-muted-foreground"}`}>
                        {message.subject}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {message.message}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </ScrollArea>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default InboxDialog;
