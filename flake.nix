{
  description = "MoodMap - Aplicación de seguimiento y bienestar emocional";

  inputs = {
    nixpkgs.url     = "github:NixOS/nixpkgs/nixos-25.05";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs = { self, nixpkgs, flake-utils }:
    flake-utils.lib.eachDefaultSystem (system:
      let
        pkgs   = nixpkgs.legacyPackages.${system};
        nodejs = pkgs.nodejs_22;

        # ── Fuentes ────────────────────────────────────────────────────────────
        # Los src usan builtins.path para tolerar espacios en los nombres de
        # directorio.  Una vez que reorganices el repo (recomendado para
        # portfolio) cámbia estos a rutas relativas simples: ./backend y
        # ./frontend.
        backendSrc = builtins.path {
          name = "moodmap-backend-src";
          path = ./Fase\ 2/Evidencias\ Proyecto\ MoodMap/BackEndMoodMap;
        };

        frontendSrc = builtins.path {
          name = "moodmap-frontend-src";
          path = ./Fase\ 2/Evidencias\ Proyecto\ MoodMap/FrontEndMoodMapAppMovil;
        };

      in {
        # ── Shell de desarrollo ────────────────────────────────────────────────
        devShells.default = pkgs.mkShell {
          name = "moodmap-dev";

          buildInputs = with pkgs; [
            nodejs
            jq       # útil para debuggear respuestas REST
          ];

          shellHook = ''
            # Carga variables de entorno desde .env si existe
            if [ -f .env ]; then
              set -a; source .env; set +a
            fi
            echo ""
            echo "  MoodMap – entorno de desarrollo listo"
            echo "  Node : $(node --version)"
            echo ""
            echo "  Backend  →  cd api && npm install && npm run dev"
            echo "  Frontend →  cd 'Fase 2/Evidencias Proyecto MoodMap/FrontEndMoodMapAppMovil' && npm install && npm start"
            echo ""
          '';
        };

        # ── Fuente del backend Express (api/) ─────────────────────────────────
        apiSrc = builtins.path {
          name = "moodmap-api-src";
          path = ./api;
        };

        # ── Paquete: backend Express (portfolio) ───────────────────────────────
        # Deploy destino: Vercel Serverless Functions
        packages.backend = pkgs.buildNpmPackage {
          pname   = "moodmap-api";
          version = "1.0.0";
          src     = apiSrc;
          nodejs  = nodejs;

          # Hash de node_modules.  Obtenerlo con:
          #   nix build .#backend 2>&1 | grep "got:" | awk '{print $2}'
          npmDepsHash = pkgs.lib.fakeHash;

          buildPhase = ''
            runHook preBuild
            npm run build
            runHook postBuild
          '';

          installPhase = ''
            runHook preInstall
            mkdir -p $out
            cp -r dist/. $out/
            cp package.json $out/
            runHook postInstall
          '';

          meta.description = "MoodMap API – Express + Supabase para Vercel";
        };

        # ── Paquete: frontend web (Expo web → build estático para Vercel) ─────
        packages.frontend-web = pkgs.buildNpmPackage {
          pname   = "moodmap-frontend";
          version = "1.0.0";
          src     = frontendSrc;
          nodejs  = nodejs;

          # Hash de node_modules.  Obtenerlo con:
          #   nix build .#frontend-web 2>&1 | grep "got:" | awk '{print $2}'
          npmDepsHash = pkgs.lib.fakeHash;

          buildPhase = ''
            runHook preBuild
            npm run build
            runHook postBuild
          '';

          installPhase = ''
            runHook preInstall
            mkdir -p $out
            cp -r dist/. $out/
            runHook postInstall
          '';

          meta.description = "MoodMap – build web estático (Expo) para Vercel";
        };

        # ── Paquete por defecto → backend Express ─────────────────────────────
        packages.default = self.packages.${system}.backend;
      }
    );
}
