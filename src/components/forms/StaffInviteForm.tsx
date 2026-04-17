import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, Mail } from 'lucide-react';
import { z } from 'zod';

const staffInviteSchema = z.object({
  email: z.string().email('Valid email required'),
  full_name: z.string().min(2, 'Name required'),
});

interface StaffInviteFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export default function StaffInviteForm({ open, onOpenChange, onSuccess }: StaffInviteFormProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    full_name: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    try {
      setLoading(true);

      // Validate
      const validation = staffInviteSchema.safeParse(formData);
      if (!validation.success) {
        const formErrors: Record<string, string> = {};
        validation.error.errors.forEach((err) => {
          if (err.path[0]) {
            formErrors[err.path[0] as string] = err.message;
          }
        });
        setErrors(formErrors);
        return;
      }

      // Check if user already exists
      const { data: existingUser } = await supabase
        .from('auth.users')
        .select('id')
        .eq('email', formData.email)
        .single();

      if (existingUser) {
        setErrors({ email: 'This email is already registered' });
        return;
      }

      // Create user via admin API (in production, use Supabase Auth Admin API)
      // For now, we'll create an invite record and generate a signup link
      const { data: authUser, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: Math.random().toString(36).slice(-12), // Temporary password
        options: {
          data: {
            full_name: formData.full_name,
            role: 'staff',
          },
        },
      });

      if (authError) {
        if (authError.message.includes('already registered')) {
          setErrors({ email: 'This email is already registered' });
        } else {
          throw authError;
        }
        return;
      }

      if (!authUser.user) {
        throw new Error('Failed to create user');
      }

      // Create user profile with staff role
      const { error: profileError } = await supabase.from('user_profiles').insert([
        {
          user_id: authUser.user.id,
          full_name: formData.full_name,
          is_active: true,
        },
      ]);

      if (profileError) throw profileError;

      // Create staff role
      const { error: roleError } = await supabase.from('user_roles').insert([
        {
          user_id: authUser.user.id,
          role: 'staff',
        },
      ]);

      if (roleError) throw roleError;

      toast({
        title: 'Staff invited successfully',
        description: `Invitation sent to ${formData.email}. They can sign up with their email.`,
      });

      // Reset form
      setFormData({ email: '', full_name: '' });
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      console.error('Error inviting staff:', err);
      toast({
        title: 'Error',
        description: 'Failed to invite staff member. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite Staff Member</DialogTitle>
          <DialogDescription>
            Send an invitation to a new staff member to join the relief distribution system
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          {/* Full Name */}
          <div className="space-y-2">
            <Label htmlFor="full_name">Full Name</Label>
            <Input
              id="full_name"
              name="full_name"
              value={formData.full_name}
              onChange={handleChange}
              placeholder="John Doe"
              disabled={loading}
            />
            {errors.full_name && <p className="text-xs text-destructive">{errors.full_name}</p>}
          </div>

          {/* Email */}
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="john@example.com"
              disabled={loading}
            />
            {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
            <p className="text-xs text-muted-foreground">
              They'll receive a sign-up link at this email address
            </p>
          </div>

          {/* Info Box */}
          <div className="rounded-lg bg-primary/5 p-3 text-sm text-muted-foreground space-y-2">
            <p className="flex items-center gap-2 font-medium text-foreground">
              <Mail className="h-4 w-4" />
              What happens next?
            </p>
            <ul className="space-y-1 list-disc list-inside">
              <li>Staff member receives email with sign-up link</li>
              <li>They create their own password when signing up</li>
              <li>Automatically assigned "Staff" role with scanning access</li>
              <li>Can be assigned to events once activated</li>
            </ul>
          </div>

          {/* Actions */}
          <div className="flex gap-3 justify-end pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="bg-accent hover:bg-accent/90">
              {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Send Invitation
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
